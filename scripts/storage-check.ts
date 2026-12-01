// End-to-end check of the R2 storage layer against the DEV bucket (card A-17).
//
//   npm run storage:check                # 8 steps, exit 0 when all pass
//   npm run storage:check -- --keep      # keep the step-2 object, print its UNSIGNED URL (V-07 manual check)
//   npm run storage:check -- --cleanup   # delete objects kept by --keep
//
// Reads R2_* from process.env (.env / .env.local via tsx --env-file-if-exists;
// a value set on the command line wins) through the PURE core
// (src/lib/storage-core.ts) — never serverEnv / server-only.
//
// Fail-closed: the configuration must be complete AND the bucket must end in
// "-dev", otherwise exit 1 BEFORE the first request. The prod bucket is never
// touched.
//
// Output hygiene: one ✓/✗ line per step; never a signed URL, header, access
// key or secret. Errors print `name: message` only for our own error classes
// (built without URLs); any other error prints its name only.
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  assertObjectKey,
  buildObjectKey,
  deleteObject,
  headObject,
  objectUrl,
  presignGet,
  presignPut,
  putObject,
  readStorageConfig,
  REQUEST_TIMEOUT_MS,
  StorageKeyError,
  StorageRequestError,
  type StorageConfig,
  type StorageDeps,
} from "../src/lib/storage-core";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEYS_FILE = join(REPO_ROOT, ".storage-check-keys.json");
const KEY_PREFIX = "storage-check/";

class CheckFailed extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckFailed";
  }
}

function ok(text: string): void {
  console.log(`✓ ${text}`);
}

function bad(text: string): void {
  console.log(`✗ ${text}`);
}

/** Safe one-line description of any thrown value. */
function describe(error: unknown): string {
  if (
    error instanceof StorageRequestError ||
    error instanceof StorageKeyError ||
    error instanceof CheckFailed ||
    error instanceof RangeError
  ) {
    return `${error.name}: ${error.message}`;
  }
  return error instanceof Error ? error.name : "galat tak dikenal";
}

/**
 * fetch() for signed/unsigned URLs built by this script. A network failure is
 * re-thrown WITHOUT its message (undici embeds the URL there).
 */
async function rawFetch(
  label: string,
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new CheckFailed(
      `${label}: galat jaringan (${error instanceof Error ? error.name : "?"})`,
    );
  }
}

async function statusOf(
  label: string,
  url: string,
  init?: RequestInit,
): Promise<number> {
  const response = await rawFetch(label, url, init);
  await response.body?.cancel().catch(() => undefined);
  return response.status;
}

function readKeptKeys(): string[] {
  if (!existsSync(KEYS_FILE)) return [];
  const parsed: unknown = JSON.parse(readFileSync(KEYS_FILE, "utf8"));
  if (!Array.isArray(parsed))
    throw new CheckFailed("isi berkas kunci tidak valid");
  return parsed.filter(
    (key): key is string =>
      typeof key === "string" && key.startsWith(KEY_PREFIX),
  );
}

function writeKeptKeys(keys: string[]): void {
  writeFileSync(KEYS_FILE, `${JSON.stringify(keys, null, 2)}\n`);
}

/** Deletes each key and confirms headObject → null. Returns true when all gone. */
async function deleteAll(
  config: StorageConfig,
  deps: StorageDeps,
  keys: string[],
): Promise<boolean> {
  let allGone = true;
  for (const key of keys) {
    try {
      assertObjectKey(key);
      await deleteObject(config, deps, key);
      if ((await headObject(config, deps, key)) !== null) {
        bad(`hapus ${key}: objek masih ada setelah delete`);
        allGone = false;
      }
    } catch (error) {
      bad(`hapus ${key}: ${describe(error)}`);
      allGone = false;
    }
  }
  return allGone;
}

function resolveConfig(): StorageConfig {
  const result = readStorageConfig(process.env);
  if (result.status === "missing") {
    bad("1. konfigurasi: R2_* belum diisi di .env.local");
    process.exit(1);
  }
  if (result.status === "incomplete") {
    bad(`1. konfigurasi: belum lengkap, kosong: ${result.missing.join(", ")}`);
    process.exit(1);
  }
  if (result.status === "invalid") {
    bad(`1. konfigurasi: bentuk tidak valid: ${result.invalid.join(", ")}`);
    process.exit(1);
  }
  const { config } = result;
  const target = `${config.accountId.slice(0, 4)}…/${config.bucket}`;
  // Fail-closed guard: only a *-dev bucket, checked before any request.
  if (!config.bucket.endsWith("-dev")) {
    bad(
      `1. konfigurasi: target ${target} bukan bucket -dev; storage:check hanya untuk bucket dev`,
    );
    process.exit(1);
  }
  ok(`1. konfigurasi lengkap · target ${target}`);
  return config;
}

async function runChecks(
  config: StorageConfig,
  deps: StorageDeps,
  keep: boolean,
): Promise<boolean> {
  const created: string[] = [];
  let keptKey: string | undefined;
  let passed = true;
  let step = 2;
  const newKey = () =>
    buildObjectKey("storage-check", "txt", {
      now: new Date(),
      uuid: randomUUID(),
    });

  try {
    // 2. Server-side upload.
    const key = newKey();
    const content = `binzi storage:check ${randomBytes(16).toString("base64url")}`;
    created.push(key);
    await putObject(
      config,
      deps,
      key,
      new TextEncoder().encode(content),
      "text/plain",
    );
    ok(`2. putObject ${key}`);

    step = 3;
    // 3. V-07: the bucket must not serve unsigned requests.
    const unsigned = await statusOf(
      "3. GET tanpa tanda tangan",
      objectUrl(config, key),
    );
    if (![400, 401, 403].includes(unsigned)) {
      throw new CheckFailed(
        `3. V-07: GET tanpa tanda tangan mendapat HTTP ${unsigned}, diharapkan 400/401/403`,
      );
    }
    ok(`3. V-07: GET tanpa tanda tangan ditolak (HTTP ${unsigned})`);

    step = 4;
    // 4. Presigned GET returns the exact content.
    const getUrl = await presignGet(config, deps, key, {
      expiresInSeconds: 60,
    });
    const response = await rawFetch("4. GET presigned", getUrl);
    const text = await response.text();
    if (response.status !== 200 || text !== content) {
      throw new CheckFailed(
        `4. GET presigned: HTTP ${response.status}, isi ${text === content ? "sama" : "berbeda"}; diharapkan 200 dan isi sama`,
      );
    }
    ok("4. presignGet → GET 200, isi sama persis");

    step = 5;
    // 5. An expired presigned GET is rejected (clock moved back 1 h).
    const expiredUrl = await presignGet(
      config,
      { now: () => new Date(Date.now() - 3_600_000) },
      key,
      { expiresInSeconds: 60 },
    );
    const expired = await statusOf("5. GET kedaluwarsa", expiredUrl);
    if (expired !== 403) {
      throw new CheckFailed(
        `5. GET kedaluwarsa: HTTP ${expired}, diharapkan 403`,
      );
    }
    ok("5. presignGet kedaluwarsa → 403");

    step = 6;
    // 6. Presigned PUT with exactly the signed headers.
    const putKey = newKey();
    const body = new TextEncoder().encode(
      `put ${randomBytes(12).toString("base64url")}`,
    );
    const n = body.byteLength;
    created.push(putKey);
    const presigned = await presignPut(config, deps, putKey, {
      contentType: "text/plain",
      contentLength: n,
      maxBytes: 1024,
      expiresInSeconds: 60,
    });
    const putStatus = await statusOf("6. PUT presigned", presigned.url, {
      method: presigned.method,
      headers: { "content-type": presigned.headers["content-type"] },
      body,
    });
    if (putStatus !== 200) {
      throw new CheckFailed(
        `6. PUT presigned: HTTP ${putStatus}, diharapkan 200`,
      );
    }
    const head = await headObject(config, deps, putKey);
    if (!head || head.sizeBytes !== n || head.contentType !== "text/plain") {
      throw new CheckFailed(
        `6. headObject: ${head ? `${head.sizeBytes} byte, ${head.contentType}` : "null"}; diharapkan ${n} byte, text/plain`,
      );
    }
    ok(`6. presignPut → PUT 200; headObject ${n} byte, text/plain`);

    step = 7;
    // 7. The signature binds size and type. Content-Length is a forbidden
    //    fetch header, so the size is changed through the body itself.
    const longer = new Uint8Array(n + 1).fill(0x61);
    const wrongLength = await statusOf("7a. PUT panjang beda", presigned.url, {
      method: "PUT",
      headers: { "content-type": "text/plain" },
      body: longer,
    });
    const wrongType = await statusOf("7b. PUT tipe beda", presigned.url, {
      method: "PUT",
      headers: { "content-type": "text/html" },
      body,
    });
    if (wrongLength !== 403 || wrongType !== 403) {
      throw new CheckFailed(
        `7. PUT dengan Content-Length beda → HTTP ${wrongLength}, Content-Type beda → HTTP ${wrongType}; keduanya diharapkan 403`,
      );
    }
    ok("7. PUT dengan Content-Length beda → 403; Content-Type beda → 403");

    if (keep) keptKey = key;
  } catch (error) {
    // CheckFailed messages already start with their step number.
    bad(
      error instanceof CheckFailed
        ? describe(error)
        : `${step}. ${describe(error)}`,
    );
    passed = false;
  } finally {
    // 8. Cleanup (always). With --keep, the step-2 object stays on purpose.
    const toDelete = created.filter((key) => key !== keptKey);
    if (await deleteAll(config, deps, toDelete)) {
      ok(`8. ${toDelete.length} objek uji dihapus; headObject → null`);
    } else {
      bad("8. pembersihan gagal (lihat baris di atas)");
      passed = false;
    }
  }

  if (keptKey) {
    writeKeptKeys([...new Set([...readKeptKeys(), keptKey])]);
    console.log(
      `· --keep: objek disimpan. URL TANPA tanda tangan (harus ditolak di jendela penyamaran):\n  ${objectUrl(config, keptKey)}\n· hapus nanti dengan: npm run storage:check -- --cleanup`,
    );
  }
  return passed;
}

async function cleanup(
  config: StorageConfig,
  deps: StorageDeps,
): Promise<boolean> {
  const keys = readKeptKeys();
  if (keys.length === 0) {
    ok("cleanup: tidak ada objek tersimpan");
    return true;
  }
  const allGone = await deleteAll(config, deps, keys);
  if (allGone) {
    writeKeptKeys([]);
    ok(`cleanup: ${keys.length} objek dihapus; headObject → null`);
  } else {
    bad("cleanup: sebagian objek gagal dihapus; berkas kunci dipertahankan");
  }
  return allGone;
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const unknown = [...args].filter(
    (arg) => arg !== "--keep" && arg !== "--cleanup",
  );
  if (unknown.length > 0 || (args.has("--keep") && args.has("--cleanup"))) {
    console.error(
      "Pemakaian: npm run storage:check [-- --keep | -- --cleanup]",
    );
    process.exit(1);
  }

  const config = resolveConfig();
  const deps: StorageDeps = {
    fetch: (input, init) => fetch(input, init),
    now: () => new Date(),
  };

  const passed = args.has("--cleanup")
    ? await cleanup(config, deps)
    : await runChecks(config, deps, args.has("--keep"));
  process.exit(passed ? 0 : 1);
}

const entry = process.argv[1];
const invokedAsScript =
  entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href;
if (invokedAsScript) {
  main().catch((error: unknown) => {
    bad(describe(error));
    process.exit(1);
  });
}
