import { afterEach, describe, expect, it, vi } from "vitest";

import {
  assertObjectKey,
  buildObjectKey,
  deleteObject,
  GET_EXPIRES,
  headObject,
  objectUrl,
  presignGet,
  presignPut,
  PUT_EXPIRES,
  putObject,
  readStorageConfig,
  REQUEST_TIMEOUT_MS,
  StorageKeyError,
  StorageRequestError,
  type StorageConfig,
  type StorageDeps,
} from "./storage-core";

// Obvious dummies — never real credentials.
const ACCOUNT_ID = "ab".repeat(16);
const ACCESS_KEY_ID = "PLANTEDACCESSKEYID01";
const SECRET = "planted-secret-access-key-must-never-leak";
const CONFIG: StorageConfig = {
  accountId: ACCOUNT_ID,
  accessKeyId: ACCESS_KEY_ID,
  secretAccessKey: SECRET,
  bucket: "binzi-media-dev",
};
const NOW = new Date("2026-12-01T03:04:05.678Z");
const UUID = "3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b";
const KEY = `images/2026/12/${UUID}.png`;
const HOST = `${ACCOUNT_ID}.r2.cloudflarestorage.com`;

type FetchCall = { url: string; init: RequestInit };

function fakeFetch(response: () => Response) {
  const calls: FetchCall[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init: init ?? {} });
    return response();
  });
  return { fetch: fn as unknown as typeof fetch, calls, fn };
}

function deps(fetchImpl: typeof fetch): StorageDeps {
  return { fetch: fetchImpl, now: () => NOW };
}

function first(calls: FetchCall[]): FetchCall {
  const call = calls[0];
  if (!call) throw new Error("fetch was not called");
  return call;
}

function headerOf(call: FetchCall, name: string): string | null {
  return new Headers(call.init.headers).get(name);
}

function expectNoSecrets(text: string) {
  expect(text).not.toContain(SECRET);
  expect(text).not.toContain(ACCESS_KEY_ID);
  expect(text).not.toContain("X-Amz-Signature");
  expect(text).not.toMatch(/https?:\/\//);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("buildObjectKey / assertObjectKey", () => {
  it("builds {kind}/{yyyy}/{mm}/{uuid}.{ext} in UTC that passes assertObjectKey", () => {
    // 1 Dec 00:30 in UTC+7 is still November in UTC.
    const key = buildObjectKey("videos", "mp4", {
      now: new Date("2026-11-30T17:30:00Z"),
      uuid: UUID,
    });
    expect(key).toBe(`videos/2026/11/${UUID}.mp4`);
    expect(() => assertObjectKey(key)).not.toThrow();
  });

  it.each(["images", "videos", "documents", "storage-check"] as const)(
    "accepts kind %s",
    (kind) => {
      expect(() =>
        assertObjectKey(buildObjectKey(kind, "txt", { now: NOW, uuid: UUID })),
      ).not.toThrow();
    },
  );

  it.each([
    ["../x", "../x"],
    ["a .. segment", `images/2026/12/../${UUID}.png`],
    ["a leading slash", `/images/2026/12/${UUID}.png`],
    ["an uppercase name", "images/2026/12/ABC.png"],
    ["an uppercase uuid", `images/2026/12/${UUID.toUpperCase()}.png`],
    ["a space", `images/2026/12/${UUID} .png`],
    ["a 6-letter extension", `images/2026/12/${UUID}.abcdef`],
    ["an unknown kind", `avatars/2026/12/${UUID}.png`],
    ["month 13", `images/2026/13/${UUID}.png`],
    [
      "a non-v4 uuid",
      "images/2026/12/3f2b8c1e-9a4d-1e6f-8b7a-1c2d3e4f5a6b.png",
    ],
    ["an empty string", ""],
  ])("rejects %s", (_label, key) => {
    expect(() => assertObjectKey(key)).toThrow(StorageKeyError);
  });

  it("rejects an unknown kind, bad extension or bad uuid in buildObjectKey", () => {
    expect(() =>
      buildObjectKey("avatars" as never, "png", { now: NOW, uuid: UUID }),
    ).toThrow(StorageKeyError);
    expect(() =>
      buildObjectKey("images", "PNG", { now: NOW, uuid: UUID }),
    ).toThrow(StorageKeyError);
    expect(() =>
      buildObjectKey("images", "abcdef", { now: NOW, uuid: UUID }),
    ).toThrow(StorageKeyError);
    expect(() =>
      buildObjectKey("images", "png", { now: NOW, uuid: "x" }),
    ).toThrow(StorageKeyError);
  });
});

describe("objectUrl", () => {
  it("is path-style on the account endpoint", () => {
    expect(objectUrl(CONFIG, KEY)).toBe(
      `https://${HOST}/binzi-media-dev/${KEY}`,
    );
  });
});

describe("presignGet", () => {
  it("signs a path-style URL with SigV4 query parameters", async () => {
    const url = new URL(
      await presignGet(CONFIG, { now: () => NOW }, KEY, {
        expiresInSeconds: 3600,
      }),
    );
    expect(url.host).toBe(HOST);
    expect(url.pathname).toBe(`/binzi-media-dev/${KEY}`);
    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("3600");
    expect(url.searchParams.get("X-Amz-Date")).toBe("20261201T030405Z");
    const credential = url.searchParams.get("X-Amz-Credential") ?? "";
    expect(credential.startsWith(`${ACCESS_KEY_ID}/`)).toBe(true);
    expect(credential).toContain("/auto/s3/aws4_request");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(url.toString()).not.toContain(SECRET);
    expect(decodeURIComponent(url.toString())).not.toContain(SECRET);
  });

  it("defaults to 2 hours, not aws4fetch's 86400", async () => {
    const url = new URL(await presignGet(CONFIG, { now: () => NOW }, KEY));
    expect(url.searchParams.get("X-Amz-Expires")).toBe(
      String(GET_EXPIRES.default),
    );
    expect(GET_EXPIRES.default).toBe(7200);
  });

  it("puts response-content-type/-disposition in the signed query", async () => {
    const sign = (type: string) =>
      presignGet(CONFIG, { now: () => NOW }, KEY, {
        expiresInSeconds: 600,
        responseContentType: type,
        responseContentDisposition: 'inline; filename="a.png"',
      });
    const url = new URL(await sign("image/png"));
    expect(url.searchParams.get("response-content-type")).toBe("image/png");
    expect(url.searchParams.get("response-content-disposition")).toBe(
      'inline; filename="a.png"',
    );
    expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
    // Part of the canonical request: changing it changes the signature.
    const other = new URL(await sign("image/jpeg"));
    expect(other.searchParams.get("X-Amz-Signature")).not.toBe(
      url.searchParams.get("X-Amz-Signature"),
    );
  });

  it("accepts exactly the expiry bounds", async () => {
    for (const expiresInSeconds of [GET_EXPIRES.min, GET_EXPIRES.max]) {
      await expect(
        presignGet(CONFIG, { now: () => NOW }, KEY, { expiresInSeconds }),
      ).resolves.toContain("X-Amz-Signature");
    }
  });

  it("rejects expiresInSeconds below 60", async () => {
    await expect(
      presignGet(CONFIG, { now: () => NOW }, KEY, { expiresInSeconds: 59 }),
    ).rejects.toThrow(RangeError);
  });

  it("rejects expiresInSeconds above 7200", async () => {
    await expect(
      presignGet(CONFIG, { now: () => NOW }, KEY, { expiresInSeconds: 7201 }),
    ).rejects.toThrow(RangeError);
  });
});

describe("presignPut", () => {
  const put = (overrides: Partial<Parameters<typeof presignPut>[3]> = {}) =>
    presignPut(CONFIG, { now: () => NOW }, KEY, {
      contentType: "image/png",
      contentLength: 1234,
      maxBytes: 5000,
      expiresInSeconds: 600,
      ...overrides,
    });

  it("signs content-length, content-type and host", async () => {
    const result = await put();
    const url = new URL(result.url);
    const signed = (url.searchParams.get("X-Amz-SignedHeaders") ?? "").split(
      ";",
    );
    expect(signed).toEqual(["content-length", "content-type", "host"]);
    expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
    expect(result.url).not.toContain(SECRET);
  });

  it("returns method PUT and exactly the signed headers", async () => {
    const result = await put();
    expect(result.method).toBe("PUT");
    expect(result.headers).toEqual({
      "content-type": "image/png",
      "content-length": "1234",
    });
  });

  it("defaults to 10 minutes", async () => {
    const result = await put({ expiresInSeconds: undefined });
    expect(new URL(result.url).searchParams.get("X-Amz-Expires")).toBe(
      String(PUT_EXPIRES.default),
    );
  });

  it("accepts exactly the expiry bounds and rejects one outside", async () => {
    await expect(
      put({ expiresInSeconds: PUT_EXPIRES.min }),
    ).resolves.toBeDefined();
    await expect(
      put({ expiresInSeconds: PUT_EXPIRES.max }),
    ).resolves.toBeDefined();
    await expect(
      put({ expiresInSeconds: PUT_EXPIRES.min - 1 }),
    ).rejects.toThrow(RangeError);
    await expect(
      put({ expiresInSeconds: PUT_EXPIRES.max + 1 }),
    ).rejects.toThrow(RangeError);
  });

  it("accepts contentLength === maxBytes and rejects maxBytes + 1 or ≤ 0", async () => {
    await expect(put({ contentLength: 5000 })).resolves.toBeDefined();
    await expect(put({ contentLength: 5001 })).rejects.toThrow(RangeError);
    await expect(put({ contentLength: 0 })).rejects.toThrow(RangeError);
    await expect(put({ contentLength: -1 })).rejects.toThrow(RangeError);
    await expect(put({ contentLength: 1.5 })).rejects.toThrow(RangeError);
  });
});

describe("signature", () => {
  it("is deterministic for the same clock and input", async () => {
    const a = await presignGet(CONFIG, { now: () => NOW }, KEY, {
      expiresInSeconds: 600,
    });
    const b = await presignGet(CONFIG, { now: () => NOW }, KEY, {
      expiresInSeconds: 600,
    });
    expect(a).toBe(b);
  });

  it("different Content-Length yields a different X-Amz-Signature", async () => {
    const sig = async (contentLength: number) =>
      new URL(
        (
          await presignPut(CONFIG, { now: () => NOW }, KEY, {
            contentType: "text/plain",
            contentLength,
            maxBytes: 100,
          })
        ).url,
      ).searchParams.get("X-Amz-Signature");
    expect(await sig(10)).not.toBe(await sig(11));
  });

  it("different Content-Type yields a different X-Amz-Signature", async () => {
    const sig = async (contentType: string) =>
      new URL(
        (
          await presignPut(CONFIG, { now: () => NOW }, KEY, {
            contentType,
            contentLength: 10,
            maxBytes: 100,
          })
        ).url,
      ).searchParams.get("X-Amz-Signature");
    expect(await sig("text/plain")).not.toBe(await sig("text/html"));
  });
});

describe("invalid keys never reach the network", () => {
  const BAD = "../x";

  it("rejects before signing or fetching in every key-taking function", async () => {
    const { fetch, fn } = fakeFetch(() => new Response(null, { status: 200 }));
    const d = deps(fetch);
    expect(() => objectUrl(CONFIG, BAD)).toThrow(StorageKeyError);
    await expect(presignGet(CONFIG, d, BAD)).rejects.toThrow(StorageKeyError);
    await expect(
      presignPut(CONFIG, d, BAD, {
        contentType: "text/plain",
        contentLength: 1,
        maxBytes: 1,
      }),
    ).rejects.toThrow(StorageKeyError);
    await expect(
      putObject(CONFIG, d, BAD, new Uint8Array([1]), "text/plain"),
    ).rejects.toThrow(StorageKeyError);
    await expect(headObject(CONFIG, d, BAD)).rejects.toThrow(StorageKeyError);
    await expect(deleteObject(CONFIG, d, BAD)).rejects.toThrow(StorageKeyError);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("putObject", () => {
  it("PUTs the body to the object URL with content-type and a SigV4 header", async () => {
    const { fetch, calls } = fakeFetch(
      () => new Response(null, { status: 200 }),
    );
    const body = new TextEncoder().encode("halo");
    await putObject(CONFIG, deps(fetch), KEY, body, "text/plain");
    expect(calls).toHaveLength(1);
    expect(first(calls).init.method).toBe("PUT");
    expect(first(calls).url).toBe(`https://${HOST}/binzi-media-dev/${KEY}`);
    expect(headerOf(first(calls), "content-type")).toBe("text/plain");
    expect(headerOf(first(calls), "authorization")).toMatch(
      /^AWS4-HMAC-SHA256 /,
    );
    expect(first(calls).init.body).toBe(body);
  });

  it("sends an AbortSignal with the 10 s timeout", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const { fetch, calls } = fakeFetch(
      () => new Response(null, { status: 200 }),
    );
    await putObject(
      CONFIG,
      deps(fetch),
      KEY,
      new Uint8Array([1]),
      "text/plain",
    );
    expect(timeout).toHaveBeenCalledWith(REQUEST_TIMEOUT_MS);
    expect(REQUEST_TIMEOUT_MS).toBe(10_000);
    expect(first(calls).init.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("headObject", () => {
  it("HEADs and returns size and content type", async () => {
    const { fetch, calls } = fakeFetch(
      () =>
        new Response(null, {
          status: 200,
          headers: { "content-length": "42", "content-type": "text/plain" },
        }),
    );
    await expect(headObject(CONFIG, deps(fetch), KEY)).resolves.toEqual({
      sizeBytes: 42,
      contentType: "text/plain",
    });
    expect(first(calls).init.method).toBe("HEAD");
    expect(first(calls).init.signal).toBeInstanceOf(AbortSignal);
  });

  it("returns null on 404", async () => {
    const { fetch } = fakeFetch(() => new Response(null, { status: 404 }));
    await expect(headObject(CONFIG, deps(fetch), KEY)).resolves.toBeNull();
  });
});

describe("deleteObject", () => {
  it("DELETEs the object URL", async () => {
    const { fetch, calls } = fakeFetch(
      () => new Response(null, { status: 204 }),
    );
    await deleteObject(CONFIG, deps(fetch), KEY);
    expect(first(calls).init.method).toBe("DELETE");
    expect(first(calls).url).toBe(`https://${HOST}/binzi-media-dev/${KEY}`);
    expect(first(calls).init.signal).toBeInstanceOf(AbortSignal);
  });

  it("treats 404 as success", async () => {
    const { fetch } = fakeFetch(() => new Response(null, { status: 404 }));
    await expect(
      deleteObject(CONFIG, deps(fetch), KEY),
    ).resolves.toBeUndefined();
  });
});

describe("StorageRequestError", () => {
  it.each([
    [
      "putObject",
      () => (f: typeof fetch) =>
        putObject(CONFIG, deps(f), KEY, new Uint8Array([1]), "text/plain"),
    ],
    ["headObject", () => (f: typeof fetch) => headObject(CONFIG, deps(f), KEY)],
    [
      "deleteObject",
      () => (f: typeof fetch) => deleteObject(CONFIG, deps(f), KEY),
    ],
  ] as const)(
    "%s: 500 → StorageRequestError without secret, access key, URL or X-Amz-Signature",
    async (_name, make) => {
      const { fetch } = fakeFetch(
        () => new Response("<Error>internal</Error>", { status: 500 }),
      );
      const error = await make()(fetch).then(
        () => null,
        (e: unknown) => e,
      );
      expect(error).toBeInstanceOf(StorageRequestError);
      const e = error as StorageRequestError;
      expect(e.status).toBe(500);
      expect(e.key).toBe(KEY);
      expect(e.message).toContain("HTTP 500");
      expectNoSecrets(e.message);
      expectNoSecrets(String(e));
      expect(e.cause).toBeUndefined();
    },
  );

  it("wraps a network error as status null without the raw message or cause", async () => {
    // undici-style failure whose message embeds a signed URL.
    const signed = await presignGet(CONFIG, { now: () => NOW }, KEY);
    const leaky = Object.assign(new TypeError(`fetch failed: ${signed}`), {
      cause: new Error(`connect ECONNREFUSED ${signed} ${SECRET}`),
    });
    const fn = vi.fn(async () => {
      throw leaky;
    });
    const error = await headObject(
      CONFIG,
      deps(fn as unknown as typeof fetch),
      KEY,
    ).then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(StorageRequestError);
    const e = error as StorageRequestError;
    expect(e.status).toBeNull();
    expect(e.operation).toBe("head");
    expect(e.message).toContain("TypeError");
    expectNoSecrets(e.message);
    expectNoSecrets(String(e));
    expect(e.cause).toBeUndefined();
  });

  it("wraps a timeout as status null", async () => {
    const fn = vi.fn(async () => {
      throw new DOMException(
        "The operation was aborted due to timeout",
        "TimeoutError",
      );
    });
    const error = await deleteObject(
      CONFIG,
      deps(fn as unknown as typeof fetch),
      KEY,
    ).then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(StorageRequestError);
    expect((error as StorageRequestError).status).toBeNull();
    expect((error as StorageRequestError).message).toContain("TimeoutError");
  });
});

describe("readStorageConfig", () => {
  const FULL = {
    R2_ACCOUNT_ID: ACCOUNT_ID,
    R2_ACCESS_KEY_ID: ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: SECRET,
    R2_BUCKET: "binzi-media-dev",
  };

  it("returns ok with all four set", () => {
    expect(readStorageConfig(FULL)).toEqual({ status: "ok", config: CONFIG });
  });

  it("returns missing when none or only empty strings are set", () => {
    expect(readStorageConfig({})).toEqual({ status: "missing" });
    expect(readStorageConfig({ R2_BUCKET: " ", R2_ACCOUNT_ID: "" })).toEqual({
      status: "missing",
    });
  });

  it("returns incomplete with the names of the missing variables", () => {
    expect(readStorageConfig({ R2_BUCKET: "binzi-media-dev" })).toEqual({
      status: "incomplete",
      missing: ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"],
    });
  });

  it("returns invalid with names only, never values", () => {
    const result = readStorageConfig({
      ...FULL,
      R2_ACCOUNT_ID: "NOT-HEX",
      R2_BUCKET: "Bad_Bucket",
    });
    expect(result).toEqual({
      status: "invalid",
      invalid: ["R2_ACCOUNT_ID", "R2_BUCKET"],
    });
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });
});
