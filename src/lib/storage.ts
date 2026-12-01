import "server-only";

// Server-side entry point of the R2 storage layer (card A-17). Application
// code imports THIS module, never `./storage-core` (see its header).
//
// Binds the pure core to `serverEnv` (all four R2_* or none, validated at
// startup), the global `fetch` and the real clock. Without R2_* the app runs
// normally and only storage callers fail, with StorageNotConfiguredError
// (500, message without any secret) — CI, build and e2e run without R2.
import { serverEnv } from "@/config/env.server";
import { AppError } from "@/lib/errors";

import {
  buildObjectKey,
  deleteObject,
  headObject,
  presignGet,
  presignPut,
  putObject,
  type ObjectKind,
  type PresignedPut,
  type PresignGetOptions,
  type PresignPutOptions,
  type StorageConfig,
  type StorageDeps,
} from "./storage-core";

export {
  StorageKeyError,
  StorageRequestError,
  type ObjectKind,
  type PresignedPut,
} from "./storage-core";

export class StorageNotConfiguredError extends AppError {
  constructor() {
    super(
      500,
      "STORAGE_NOT_CONFIGURED",
      "Penyimpanan file belum dikonfigurasi.",
    );
  }
}

/** Storage bound to the server configuration. No raw object URLs here. */
export type Storage = {
  buildObjectKey(kind: ObjectKind, ext: string): string;
  presignGet(key: string, opts?: PresignGetOptions): Promise<string>;
  presignPut(key: string, opts: PresignPutOptions): Promise<PresignedPut>;
  putObject(key: string, body: Uint8Array, contentType: string): Promise<void>;
  headObject(
    key: string,
  ): Promise<{ sizeBytes: number; contentType: string } | null>;
  deleteObject(key: string): Promise<void>;
};

function configFromEnv(): StorageConfig | null {
  const {
    R2_ACCOUNT_ID: accountId,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_BUCKET: bucket,
  } = serverEnv;
  // The env schema guarantees all four or none.
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

export function isStorageConfigured(): boolean {
  return configFromEnv() !== null;
}

export function getStorage(): Storage {
  const config = configFromEnv();
  if (!config) throw new StorageNotConfiguredError();

  const deps: StorageDeps = {
    fetch: (input, init) => fetch(input, init),
    now: () => new Date(),
  };

  return {
    buildObjectKey: (kind, ext) =>
      buildObjectKey(kind, ext, { now: deps.now(), uuid: crypto.randomUUID() }),
    presignGet: (key, opts) => presignGet(config, deps, key, opts),
    presignPut: (key, opts) => presignPut(config, deps, key, opts),
    putObject: (key, body, contentType) =>
      putObject(config, deps, key, body, contentType),
    headObject: (key) => headObject(config, deps, key),
    deleteObject: (key) => deleteObject(config, deps, key),
  };
}
