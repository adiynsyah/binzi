// Pure core of the R2 storage layer (card A-17).
//
// No `server-only`, no env import: configuration, `fetch` and the clock are
// injected, so this module is usable from Vitest AND from the tsx script
// scripts/storage-check.ts (same split as src/db/binzi-dev-target.ts).
//
// IMPORT BOUNDARY: application code must import `@/lib/storage` (server-only,
// bound to serverEnv), never this module. Only src/lib/storage.ts, the tests
// and scripts/storage-check.ts import it. Not yet enforced by ESLint (card
// A-17 decision: eslint.config.mjs is out of scope; round-2 follow-up).
//
// Guarantees:
// - The database stores object KEYS, never URLs (PRD §11.1). Keys come from
//   buildObjectKey() and every function taking a key rejects anything that
//   does not match OBJECT_KEY_PATTERN BEFORE touching the network.
// - Presigned PUT signs `content-type` and `content-length`, so the browser
//   must send exactly that type and size (R2 has no POST policy).
// - Expiry windows are enforced, never silently clamped.
// - Errors never contain a URL (signed or not), the Authorization header,
//   the access key ID or the secret. Network failures are wrapped without
//   their raw cause (undici messages can embed the request URL).
import { AwsV4Signer } from "aws4fetch";

/** Cloudflare account ID: 32 lowercase hexadecimal characters. */
export const R2_ACCOUNT_ID_PATTERN = /^[a-f0-9]{32}$/;

/** R2 bucket name: lowercase letters, digits and hyphens, 3–63 chars. */
export const R2_BUCKET_PATTERN = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;

export const OBJECT_KINDS = [
  "images",
  "videos",
  "documents",
  "storage-check",
] as const;
export type ObjectKind = (typeof OBJECT_KINDS)[number];

/** `{kind}/{yyyy}/{mm}/{uuid v4, lowercase}.{ext}` — yyyy/mm in UTC. */
export const OBJECT_KEY_PATTERN =
  /^(images|videos|documents|storage-check)\/\d{4}\/(0[1-9]|1[0-2])\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z0-9]{1,5}$/;

const EXTENSION_PATTERN = /^[a-z0-9]{1,5}$/;
const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// Printable ASCII without CR/LF; enough for a MIME type with parameters.
const CONTENT_TYPE_PATTERN = /^[\x21-\x7e][\x20-\x7e]{0,126}$/;

/** Presigned GET window in seconds (default 2 h: PRD §10.3 video TTL). */
export const GET_EXPIRES = { min: 60, max: 7200, default: 7200 } as const;
/** Presigned PUT window in seconds. */
export const PUT_EXPIRES = { min: 60, max: 900, default: 600 } as const;

export const REQUEST_TIMEOUT_MS = 10_000;

export type StorageConfig = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

export type StorageDeps = {
  fetch: typeof fetch;
  now: () => Date;
};

export type StorageOperation = "put" | "head" | "delete";

/** Programming error: invalid key or kind/extension. Never hits the network. */
export class StorageKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageKeyError";
  }
}

/**
 * R2 answered with an unexpected status, or the request never completed
 * (`status: null`: network error, timeout, abort). Carries operation, key
 * and status only — no URL, no headers, no credentials, no raw cause.
 */
export class StorageRequestError extends Error {
  readonly operation: StorageOperation;
  readonly key: string;
  readonly status: number | null;

  constructor(
    operation: StorageOperation,
    key: string,
    status: number | null,
    reason?: string,
  ) {
    const what = status === null ? "galat jaringan" : `HTTP ${status}`;
    super(
      `storage ${operation} gagal: ${what}${reason ? ` (${reason})` : ""} · kunci ${key}`,
    );
    this.name = "StorageRequestError";
    this.operation = operation;
    this.key = key;
    this.status = status;
  }
}

// ---------------------------------------------------------------- keys

export function assertObjectKey(key: string): void {
  if (typeof key !== "string" || !OBJECT_KEY_PATTERN.test(key)) {
    throw new StorageKeyError("kunci objek tidak valid");
  }
}

export function buildObjectKey(
  kind: ObjectKind,
  ext: string,
  opts: { now: Date; uuid: string },
): string {
  if (!(OBJECT_KINDS as readonly string[]).includes(kind)) {
    throw new StorageKeyError("jenis objek tidak dikenal");
  }
  if (!EXTENSION_PATTERN.test(ext)) {
    throw new StorageKeyError("ekstensi objek tidak valid");
  }
  if (!UUID_V4_PATTERN.test(opts.uuid)) {
    throw new StorageKeyError("uuid objek tidak valid");
  }
  const yyyy = String(opts.now.getUTCFullYear()).padStart(4, "0");
  const mm = String(opts.now.getUTCMonth() + 1).padStart(2, "0");
  const key = `${kind}/${yyyy}/${mm}/${opts.uuid}.${ext}`;
  assertObjectKey(key);
  return key;
}

/** Path-style object URL (unsigned). Safe to print: it must be rejected. */
export function objectUrl(config: StorageConfig, key: string): string {
  assertObjectKey(key);
  return `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}/${key}`;
}

// ---------------------------------------------------------------- config

const ENV_KEYS = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
] as const;

export type StorageConfigResult =
  | { status: "ok"; config: StorageConfig }
  | { status: "missing" }
  | { status: "incomplete"; missing: string[] }
  | { status: "invalid"; invalid: string[] };

/**
 * Reads R2_* from a plain env record with the same rules as the server env
 * schema (empty = unset, all four or none, shape patterns). Returns variable
 * NAMES only — never values.
 */
export function readStorageConfig(
  env: Record<string, string | undefined>,
): StorageConfigResult {
  const values = Object.fromEntries(
    ENV_KEYS.map((name) => {
      const raw = env[name]?.trim();
      return [name, raw ? raw : undefined];
    }),
  ) as Record<(typeof ENV_KEYS)[number], string | undefined>;

  const missing = ENV_KEYS.filter((name) => values[name] === undefined);
  if (missing.length === ENV_KEYS.length) return { status: "missing" };
  if (missing.length > 0) return { status: "incomplete", missing };

  const invalid: string[] = [];
  if (!R2_ACCOUNT_ID_PATTERN.test(values.R2_ACCOUNT_ID!)) {
    invalid.push("R2_ACCOUNT_ID");
  }
  if (!R2_BUCKET_PATTERN.test(values.R2_BUCKET!)) invalid.push("R2_BUCKET");
  if (invalid.length > 0) return { status: "invalid", invalid };

  return {
    status: "ok",
    config: {
      accountId: values.R2_ACCOUNT_ID!,
      accessKeyId: values.R2_ACCESS_KEY_ID!,
      secretAccessKey: values.R2_SECRET_ACCESS_KEY!,
      bucket: values.R2_BUCKET!,
    },
  };
}

// ---------------------------------------------------------------- signing

function amzDate(now: Date): string {
  return now.toISOString().replace(/[:-]|\.\d{3}/g, "");
}

function assertExpires(
  value: number,
  window: { min: number; max: number },
): void {
  if (!Number.isInteger(value) || value < window.min || value > window.max) {
    throw new RangeError(
      `expiresInSeconds harus bilangan bulat ${window.min}–${window.max}`,
    );
  }
}

function assertContentType(contentType: string): void {
  if (
    typeof contentType !== "string" ||
    !CONTENT_TYPE_PATTERN.test(contentType)
  ) {
    throw new RangeError("contentType tidak valid");
  }
}

export type PresignGetOptions = {
  expiresInSeconds?: number;
  responseContentType?: string;
  responseContentDisposition?: string;
};

export async function presignGet(
  config: StorageConfig,
  deps: Pick<StorageDeps, "now">,
  key: string,
  opts: PresignGetOptions = {},
): Promise<string> {
  const url = new URL(objectUrl(config, key));
  const expires = opts.expiresInSeconds ?? GET_EXPIRES.default;
  assertExpires(expires, GET_EXPIRES);

  // Set BEFORE signing: they become part of the canonical query, and an
  // explicit X-Amz-Expires stops aws4fetch from defaulting to 86400.
  url.searchParams.set("X-Amz-Expires", String(expires));
  if (opts.responseContentType !== undefined) {
    assertContentType(opts.responseContentType);
    url.searchParams.set("response-content-type", opts.responseContentType);
  }
  if (opts.responseContentDisposition !== undefined) {
    url.searchParams.set(
      "response-content-disposition",
      opts.responseContentDisposition,
    );
  }

  const signed = await new AwsV4Signer({
    method: "GET",
    url: url.toString(),
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
    datetime: amzDate(deps.now()),
    signQuery: true,
  }).sign();
  return signed.url.toString();
}

export type PresignPutOptions = {
  contentType: string;
  contentLength: number;
  maxBytes: number;
  expiresInSeconds?: number;
};

export type PresignedPut = {
  url: string;
  method: "PUT";
  headers: { "content-type": string; "content-length": string };
};

export async function presignPut(
  config: StorageConfig,
  deps: Pick<StorageDeps, "now">,
  key: string,
  opts: PresignPutOptions,
): Promise<PresignedPut> {
  const url = new URL(objectUrl(config, key));
  const expires = opts.expiresInSeconds ?? PUT_EXPIRES.default;
  assertExpires(expires, PUT_EXPIRES);
  assertContentType(opts.contentType);
  if (!Number.isSafeInteger(opts.maxBytes) || opts.maxBytes <= 0) {
    throw new RangeError("maxBytes harus bilangan bulat positif");
  }
  if (
    !Number.isSafeInteger(opts.contentLength) ||
    opts.contentLength <= 0 ||
    opts.contentLength > opts.maxBytes
  ) {
    throw new RangeError("contentLength harus 1…maxBytes");
  }

  url.searchParams.set("X-Amz-Expires", String(expires));
  const headers = {
    "content-type": opts.contentType,
    "content-length": String(opts.contentLength),
  };

  const signed = await new AwsV4Signer({
    method: "PUT",
    url: url.toString(),
    headers,
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
    datetime: amzDate(deps.now()),
    signQuery: true,
    // aws4fetch drops content-type/content-length from the signature by
    // default; this binds the browser to the exact type and size.
    allHeaders: true,
  }).sign();
  return { url: signed.url.toString(), method: "PUT", headers };
}

// ---------------------------------------------------------------- requests

async function send(
  config: StorageConfig,
  deps: StorageDeps,
  operation: StorageOperation,
  key: string,
  init: { method: string; headers?: Record<string, string>; body?: Uint8Array },
): Promise<Response> {
  const signed = await new AwsV4Signer({
    method: init.method,
    url: objectUrl(config, key),
    headers: init.headers,
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
    datetime: amzDate(deps.now()),
  }).sign();

  try {
    return await deps.fetch(signed.url, {
      method: signed.method,
      headers: signed.headers,
      body: init.body as BodyInit | undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    // Only the error NAME (TimeoutError, AbortError, TypeError) survives:
    // the message/cause may embed the request URL.
    const name =
      error instanceof Error && /^[A-Za-z]{1,40}$/.test(error.name)
        ? error.name
        : undefined;
    throw new StorageRequestError(operation, key, null, name);
  }
}

async function discardBody(response: Response): Promise<void> {
  await response.body?.cancel().catch(() => undefined);
}

export async function putObject(
  config: StorageConfig,
  deps: StorageDeps,
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  assertObjectKey(key);
  assertContentType(contentType);
  const response = await send(config, deps, "put", key, {
    method: "PUT",
    headers: { "content-type": contentType },
    body,
  });
  await discardBody(response);
  if (!response.ok) throw new StorageRequestError("put", key, response.status);
}

export async function headObject(
  config: StorageConfig,
  deps: StorageDeps,
  key: string,
): Promise<{ sizeBytes: number; contentType: string } | null> {
  assertObjectKey(key);
  const response = await send(config, deps, "head", key, { method: "HEAD" });
  await discardBody(response);
  if (response.status === 404) return null;
  if (!response.ok) throw new StorageRequestError("head", key, response.status);

  const sizeBytes = Number(response.headers.get("content-length"));
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0) {
    throw new StorageRequestError(
      "head",
      key,
      response.status,
      "content-length tidak valid",
    );
  }
  return { sizeBytes, contentType: response.headers.get("content-type") ?? "" };
}

export async function deleteObject(
  config: StorageConfig,
  deps: StorageDeps,
  key: string,
): Promise<void> {
  assertObjectKey(key);
  const response = await send(config, deps, "delete", key, {
    method: "DELETE",
  });
  await discardBody(response);
  // 404: already gone — deleting is idempotent.
  if (!response.ok && response.status !== 404) {
    throw new StorageRequestError("delete", key, response.status);
  }
}
