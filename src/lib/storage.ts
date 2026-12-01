import "server-only";

// Server-side entry point of the R2 storage layer (card A-17). Application
// code imports THIS module, never `./storage-core` (see its header).
//
// Binds the pure core to `serverEnv` (all four R2_* or none, validated at
// startup), the global `fetch` and the real clock. Without R2_* the app runs
// normally and only storage callers fail, with StorageNotConfiguredError
// (500, message without any secret) — CI, build and e2e run without R2.
//
// Card S1-06 decision 14: STORAGE_DRIVER=memory (e2e only, refused on
// Vercel by the env schema) swaps in the in-process store of
// ./storage-memory. It counts as configured even without R2_*, and any
// R2_* inherited from .env.local is ignored. It cannot presign: callers
// branch on `driver` (GET /media/{id} serves the bytes directly instead).
import { serverEnv } from "@/config/env.server";
import { AppError } from "@/lib/errors";

import {
  assertObjectKey,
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
import { getMemoryStore, type MemoryObject } from "./storage-memory";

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

type StorageOperations = {
  buildObjectKey(kind: ObjectKind, ext: string): string;
  presignGet(key: string, opts?: PresignGetOptions): Promise<string>;
  presignPut(key: string, opts: PresignPutOptions): Promise<PresignedPut>;
  putObject(key: string, body: Uint8Array, contentType: string): Promise<void>;
  headObject(
    key: string,
  ): Promise<{ sizeBytes: number; contentType: string } | null>;
  deleteObject(key: string): Promise<void>;
};

/** Storage bound to the server configuration. No raw object URLs here. */
export type Storage =
  | ({ readonly driver: "r2" } & StorageOperations)
  | ({
      readonly driver: "memory";
      /** e2e only: the stored bytes, or null when the key is unknown. */
      readObject(key: string): MemoryObject | null;
    } & StorageOperations);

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
  if (serverEnv.STORAGE_DRIVER === "memory") return true;
  return configFromEnv() !== null;
}

function newObjectKey(kind: ObjectKind, ext: string, now: Date): string {
  return buildObjectKey(kind, ext, { now, uuid: crypto.randomUUID() });
}

function memoryStorage(): Storage {
  const store = getMemoryStore();
  const unsupported = async (): Promise<never> => {
    throw new Error("memory storage cannot presign URLs");
  };
  return {
    driver: "memory",
    buildObjectKey: (kind, ext) => newObjectKey(kind, ext, new Date()),
    presignGet: unsupported,
    presignPut: unsupported,
    putObject: async (key, body, contentType) => {
      assertObjectKey(key);
      store.put(key, body, contentType);
    },
    headObject: async (key) => {
      assertObjectKey(key);
      return store.head(key);
    },
    deleteObject: async (key) => {
      assertObjectKey(key);
      store.delete(key);
    },
    readObject: (key) => {
      assertObjectKey(key);
      return store.read(key);
    },
  };
}

export function getStorage(): Storage {
  if (serverEnv.STORAGE_DRIVER === "memory") return memoryStorage();

  const config = configFromEnv();
  if (!config) throw new StorageNotConfiguredError();

  const deps: StorageDeps = {
    fetch: (input, init) => fetch(input, init),
    now: () => new Date(),
  };

  return {
    driver: "r2",
    buildObjectKey: (kind, ext) => newObjectKey(kind, ext, deps.now()),
    presignGet: (key, opts) => presignGet(config, deps, key, opts),
    presignPut: (key, opts) => presignPut(config, deps, key, opts),
    putObject: (key, body, contentType) =>
      putObject(config, deps, key, body, contentType),
    headObject: (key) => headObject(config, deps, key),
    deleteObject: (key) => deleteObject(config, deps, key),
  };
}
