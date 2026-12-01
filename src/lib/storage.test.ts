import { afterEach, describe, expect, it, vi } from "vitest";

// `server-only` throws outside the react-server condition; stub it.
vi.mock("server-only", () => ({}));

const SECRET = "planted-secret-access-key-must-never-leak";
const R2_FULL = {
  R2_ACCOUNT_ID: "ab".repeat(16),
  R2_ACCESS_KEY_ID: "PLANTEDACCESSKEYID01",
  R2_SECRET_ACCESS_KEY: SECRET,
  R2_BUCKET: "binzi-media-dev",
};

function stubR2(values: Partial<typeof R2_FULL>, driver = "") {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("STORAGE_DRIVER", driver);
  vi.stubEnv("VERCEL", "");
  for (const key of Object.keys(R2_FULL) as (keyof typeof R2_FULL)[]) {
    vi.stubEnv(key, values[key] ?? "");
  }
}

async function importStorage() {
  vi.resetModules();
  return import("./storage");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("storage (server wrapper)", () => {
  it("without R2_* → not configured and getStorage throws StorageNotConfiguredError", async () => {
    stubR2({});
    const { getStorage, isStorageConfigured, StorageNotConfiguredError } =
      await importStorage();
    expect(isStorageConfigured()).toBe(false);
    let caught: unknown;
    try {
      getStorage();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(StorageNotConfiguredError);
    const error = caught as InstanceType<typeof StorageNotConfiguredError>;
    expect(error.status).toBe(500);
    expect(error.code).toBe("STORAGE_NOT_CONFIGURED");
    expect(error.message).toBe("Penyimpanan file belum dikonfigurasi.");
  });

  it("with all R2_* → binds the core to serverEnv without exposing objectUrl", async () => {
    stubR2(R2_FULL);
    const { getStorage, isStorageConfigured } = await importStorage();
    expect(isStorageConfigured()).toBe(true);
    const storage = getStorage();
    expect(storage.driver).toBe("r2");
    expect(Object.keys(storage).sort()).toEqual([
      "buildObjectKey",
      "deleteObject",
      "driver",
      "headObject",
      "presignGet",
      "presignPut",
      "putObject",
    ]);

    const key = storage.buildObjectKey("images", "png");
    expect(key).toMatch(/^images\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/);
    const url = new URL(
      await storage.presignGet(key, { expiresInSeconds: 60 }),
    );
    expect(url.host).toBe(`${R2_FULL.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`);
    expect(url.pathname).toBe(`/binzi-media-dev/${key}`);
    expect(url.toString()).not.toContain(SECRET);
  });

  it("uses the global fetch for object requests", async () => {
    stubR2(R2_FULL);
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    const { getStorage } = await importStorage();
    const storage = getStorage();
    await expect(
      storage.headObject(storage.buildObjectKey("documents", "pdf")),
    ).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("storage (STORAGE_DRIVER=memory, card S1-06)", () => {
  it("counts as configured even with every R2_* empty (owner addition 3)", async () => {
    stubR2({}, "memory");
    const { getStorage, isStorageConfigured } = await importStorage();
    expect(isStorageConfigured()).toBe(true);
    expect(getStorage().driver).toBe("memory");
  });

  it("wins over R2_* inherited from .env.local and never calls fetch", async () => {
    stubR2(R2_FULL, "memory");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { getStorage } = await importStorage();
    const storage = getStorage();
    expect(storage.driver).toBe("memory");
    const key = storage.buildObjectKey("images", "png");
    await storage.putObject(key, new Uint8Array([1, 2, 3]), "image/png");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("put → head → read → delete round-trip, shared across module instances", async () => {
    stubR2({}, "memory");
    const first = (await importStorage()).getStorage();
    const key = first.buildObjectKey("images", "webp");
    await first.putObject(key, new Uint8Array([9, 8, 7]), "image/webp");

    // A fresh module registry = another route bundle in the same process.
    const second = (await importStorage()).getStorage();
    await expect(second.headObject(key)).resolves.toEqual({
      sizeBytes: 3,
      contentType: "image/webp",
    });
    if (second.driver !== "memory") throw new Error("expected memory driver");
    expect(Array.from(second.readObject(key)!.body)).toEqual([9, 8, 7]);

    await second.deleteObject(key);
    await expect(first.headObject(key)).resolves.toBeNull();
    expect(second.readObject(key)).toBeNull();
  });

  it("rejects malformed keys before touching the store", async () => {
    stubR2({}, "memory");
    const { getStorage, StorageKeyError } = await importStorage();
    const storage = getStorage();
    await expect(
      storage.putObject("../etc/passwd", new Uint8Array([1]), "image/png"),
    ).rejects.toBeInstanceOf(StorageKeyError);
  });

  it("cannot presign", async () => {
    stubR2({}, "memory");
    const { getStorage } = await importStorage();
    const storage = getStorage();
    await expect(
      storage.presignGet(storage.buildObjectKey("images", "png")),
    ).rejects.toThrow(/cannot presign/);
  });
});
