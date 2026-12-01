import "server-only";

// In-process object store behind STORAGE_DRIVER=memory (card S1-06
// decision 14) — e2e ONLY. The env schema refuses "memory" whenever VERCEL
// is set, so this can never back a Preview or Production deployment.
//
// Deliberately knows nothing about keys or R2: src/lib/storage.ts wires it
// to the core's buildObjectKey/assertObjectKey (this file does not import
// storage-core — A-17 import boundary).
//
// The Map lives on globalThis under a registered symbol so every route
// bundle in the one `next start` process shares the same store.

export type MemoryObject = { body: Uint8Array; contentType: string };

export type MemoryStore = {
  put(key: string, body: Uint8Array, contentType: string): void;
  head(key: string): { sizeBytes: number; contentType: string } | null;
  delete(key: string): void;
  read(key: string): MemoryObject | null;
};

const STORE_SYMBOL = Symbol.for("binzi.e2e.memoryStorage");

type GlobalWithStore = typeof globalThis & {
  [STORE_SYMBOL]?: Map<string, MemoryObject>;
};

function objects(): Map<string, MemoryObject> {
  const holder = globalThis as GlobalWithStore;
  holder[STORE_SYMBOL] ??= new Map();
  return holder[STORE_SYMBOL];
}

export function getMemoryStore(): MemoryStore {
  return {
    put(key, body, contentType) {
      // Copy: the caller's buffer may be reused.
      objects().set(key, { body: body.slice(), contentType });
    },
    head(key) {
      const object = objects().get(key);
      return object
        ? { sizeBytes: object.body.byteLength, contentType: object.contentType }
        : null;
    },
    delete(key) {
      objects().delete(key);
    },
    read(key) {
      return objects().get(key) ?? null;
    },
  };
}
