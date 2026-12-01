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

function stubR2(values: Partial<typeof R2_FULL>) {
  vi.stubEnv("NODE_ENV", "development");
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
    expect(Object.keys(storage).sort()).toEqual([
      "buildObjectKey",
      "deleteObject",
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
