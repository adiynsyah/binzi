// Card S1-06 §2: the media service over PGlite (real migrations) with a
// fake @/lib/storage — every upload/delete step and its failure mode
// (decisions 2 & 10), the list contract, usage, rate limit and serving.
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { ZodError } from "zod";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { auditLogs, courses, mediaAssets, rateLimits, users } from "@/db/schema";
import { ForbiddenError, NotFoundError, PayloadTooLargeError } from "@/lib/errors";

const dbHolder = vi.hoisted(() => ({ current: undefined as unknown }));

// Fake storage: records calls, injects failures. Classes mirror the real
// exports the service uses.
const storageState = vi.hoisted(() => ({
  driver: "memory" as "memory" | "r2",
  configured: true,
  objects: new Map<string, { body: Uint8Array; contentType: string }>(),
  puts: 0,
  fixedKey: null as string | null,
  failDelete: false,
  presigned: [] as { key: string; opts: unknown }[],
  keyCounter: 0,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({
  db: new Proxy(
    {},
    {
      get(_target, prop) {
        const target = dbHolder.current as Record<string | symbol, unknown> | undefined;
        if (!target) throw new Error("@/db mock used before PGlite was installed");
        const value = Reflect.get(target, prop, target);
        return typeof value === "function"
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    },
  ),
}));
vi.mock("@/lib/storage", () => {
  class StorageNotConfiguredError extends Error {}
  class StorageRequestError extends Error {
    operation: string;
    status: number | null;
    constructor(operation: string, key: string, status: number | null) {
      super(`storage ${operation} gagal · kunci ${key}`);
      this.name = "StorageRequestError";
      this.operation = operation;
      this.status = status;
    }
  }
  const s = storageState;
  return {
    StorageNotConfiguredError,
    StorageRequestError,
    isStorageConfigured: () => s.configured,
    getStorage: () => {
      if (!s.configured) throw new StorageNotConfiguredError();
      return {
        driver: s.driver,
        buildObjectKey: (kind: string, ext: string) => {
          if (s.fixedKey) return s.fixedKey;
          s.keyCounter += 1;
          const tail = String(s.keyCounter).padStart(12, "0");
          return `${kind}/2026/12/00000000-0000-4000-8000-${tail}.${ext}`;
        },
        putObject: async (key: string, body: Uint8Array, contentType: string) => {
          s.puts += 1;
          s.objects.set(key, { body, contentType });
        },
        deleteObject: async (key: string) => {
          if (s.failDelete) throw new StorageRequestError("delete", key, 503);
          s.objects.delete(key);
        },
        readObject: (key: string) => s.objects.get(key) ?? null,
        presignGet: async (key: string, opts: unknown) => {
          s.presigned.push({ key, opts });
          return `https://acct.r2.cloudflarestorage.com/bucket/${key}?X-Amz-Signature=x`;
        },
      };
    },
  };
});

import {
  deleteAsset,
  describeErrorForLog,
  getImageForServing,
  getMediaDetail,
  listImagesForPicker,
  listMedia,
  MediaInUseError,
  reserveUploadSlot,
  sanitizeFilename,
  StorageNotConfiguredError,
  type MediaActor,
  updateAlt,
  uploadImage,
  UploadRateLimitedError,
} from "./service";

const EDITOR = { id: "u-editor", role: "EDITOR" as const };
const EDITOR2 = { id: "u-editor2", role: "EDITOR" as const };
const ADMIN = { id: "u-admin", role: "ADMIN" as const };
const MEMBER = { id: "u-member", role: "MEMBER" as const };

let pglite: PGlite;
let db: Db;

const be32 = (n: number) => [(n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
function png(width: number, height: number, padTo = 0): Uint8Array {
  const head = [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...be32(13), 0x49, 0x48, 0x44, 0x52, ...be32(width), ...be32(height),
    8, 6, 0, 0, 0, 0, 0, 0, 0,
  ];
  const out = new Uint8Array(Math.max(head.length, padTo));
  out.set(head);
  return out;
}
const text = (value: string) => new TextEncoder().encode(value);

beforeAll(async () => {
  pglite = new PGlite();
  const pgliteDb = drizzle(pglite, { schema });
  await migrate(pgliteDb, {
    migrationsFolder: fileURLToPath(new URL("../../db/migrations", import.meta.url)),
  });
  db = pgliteDb as unknown as Db;
  dbHolder.current = pgliteDb;
  await db.insert(users).values(
    [EDITOR, EDITOR2, ADMIN, MEMBER].map((actor, i) => ({
      id: actor.id,
      name: `Staf ${i + 1}`,
      email: `${actor.id}@example.com`,
      emailVerified: true,
      role: actor.role,
    })),
  );
});

afterAll(async () => {
  await pglite.close();
});

afterEach(() => {
  storageState.driver = "memory";
  storageState.configured = true;
  storageState.fixedKey = null;
  storageState.failDelete = false;
  storageState.presigned = [];
  vi.restoreAllMocks();
});

let counter = 0;
async function upload(actor: MediaActor = EDITOR, name?: string, alt = "Teks alternatif netral") {
  counter += 1;
  return uploadImage(actor, {
    bytes: png(160, 90),
    filename: name ?? `gambar-${counter}.png`,
    altText: alt,
  });
}

async function insertCourseWithCover(mediaId: string, status: "DRAFT" | "PUBLISHED" = "DRAFT") {
  counter += 1;
  const rows = await db
    .insert(courses)
    .values({
      title: `Kursus pemakai ${counter}`,
      slug: `kursus-pemakai-${counter}`,
      level: "BEGINNER",
      status,
      coverMediaId: mediaId,
      coverAlt: "Teks alternatif netral",
      createdBy: EDITOR.id,
      updatedBy: EDITOR.id,
    })
    .returning({ id: courses.id, title: courses.title });
  return rows[0]!;
}

async function auditRows(action: string, entityId: string) {
  return db
    .select({ before: auditLogs.before, after: auditLogs.after, actorId: auditLogs.actorId })
    .from(auditLogs)
    .where(and(eq(auditLogs.action, action), eq(auditLogs.entityId, entityId)));
}

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected a rejection");
}

function fieldMessage(error: unknown, path: string): string | undefined {
  expect(error).toBeInstanceOf(ZodError);
  return (error as ZodError).issues.find((issue) => issue.path.join(".") === path)?.message;
}

// ---------------------------------------------------------------- upload

describe("uploadImage", () => {
  it("valid PNG + alt → object stored, row + media.upload audit, DTO without key", async () => {
    const before = storageState.puts;
    const dto = await upload(EDITOR, "folder/sub\\sampul.png");
    expect(storageState.puts).toBe(before + 1);
    expect(dto).toMatchObject({
      type: "IMAGE",
      filename: "sampul.png",
      mimeType: "image/png",
      width: 160,
      height: 90,
      altText: "Teks alternatif netral",
      usageCount: 0,
      uploaderName: "Staf 1",
      actions: { canEditAlt: true, canDelete: true },
    });
    expect(JSON.stringify(dto)).not.toContain("images/");

    const audit = await auditRows("media.upload", dto.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]!.after).toEqual({
      id: dto.id,
      filename: "sampul.png",
      altText: "Teks alternatif netral",
    });
    expect(JSON.stringify(audit[0])).not.toContain("images/");
  });

  it("> 4 MB → 413 before any object is written", async () => {
    const before = storageState.puts;
    const error = await rejection(
      uploadImage(EDITOR, {
        bytes: png(10, 10, 4 * 1024 * 1024 + 1),
        filename: "besar.png",
        altText: "Teks",
      }),
    );
    expect(error).toBeInstanceOf(PayloadTooLargeError);
    expect((error as PayloadTooLargeError).message).toBe(
      "Maks. 4 MB untuk gambar. Perkecil dulu, atau unggah sebagai JPG.",
    );
    expect(storageState.puts).toBe(before);
  });

  it("exactly 4 MB is accepted", async () => {
    const dto = await uploadImage(EDITOR, {
      bytes: png(10, 10, 4 * 1024 * 1024),
      filename: "pas.png",
      altText: "Teks",
    });
    expect(dto.sizeBytes).toBe(4 * 1024 * 1024);
  });

  it.each([
    ["SVG", text('<svg xmlns="http://www.w3.org/2000/svg"/>'), "Hanya gambar JPG, PNG, atau WEBP."],
    ["GIF", text("GIF89a\u0001\u0000\u0001\u0000"), "Hanya gambar JPG, PNG, atau WEBP."],
    ["text renamed .png", text("bukan gambar"), "Hanya gambar JPG, PNG, atau WEBP."],
    ["damaged PNG", png(10, 10).slice(0, 14), "File gambar ini tidak bisa dibaca. Simpan ulang sebagai JPG atau PNG."],
    ["9000 px wide", png(9000, 10), "Gambar maks. 8000 px per sisi. Perkecil dulu."],
  ])("%s → 400 on file, no object written", async (_label, bytes, message) => {
    const before = storageState.puts;
    const error = await rejection(
      uploadImage(EDITOR, { bytes, filename: "x.png", altText: "Teks" }),
    );
    expect(fieldMessage(error, "file")).toBe(message);
    expect(storageState.puts).toBe(before);
  });

  it("empty alt → 400 on altText, no object written", async () => {
    const before = storageState.puts;
    const error = await rejection(
      uploadImage(EDITOR, { bytes: png(10, 10), filename: "x.png", altText: "   " }),
    );
    expect(fieldMessage(error, "altText")).toBe("Tulis teks alternatif dulu.");
    expect(storageState.puts).toBe(before);
  });

  it("MEMBER → 403 before anything else", async () => {
    await expect(upload(MEMBER)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("insert fails → the object is deleted again and the error surfaces", async () => {
    const first = await upload();
    const key = [...storageState.objects.keys()].at(-1)!;
    expect(first.id).toBeDefined();
    storageState.fixedKey = key; // unique storage_key → insert fails
    const objectsBefore = storageState.objects.size;

    await expect(upload()).rejects.toThrow();
    // The colliding put overwrote then removed the same key: one fewer.
    expect(storageState.objects.size).toBe(objectsBefore - 1);
  });

  it("storage not configured → StorageNotConfiguredError, no row", async () => {
    storageState.configured = false;
    const before = (await db.select({ id: mediaAssets.id }).from(mediaAssets)).length;
    await expect(upload()).rejects.toBeInstanceOf(StorageNotConfiguredError);
    expect((await db.select({ id: mediaAssets.id }).from(mediaAssets)).length).toBe(before);
  });
});

describe("sanitizeFilename (owner addition 5)", () => {
  it("drops the path, control and format characters, cuts to 120", () => {
    expect(sanitizeFilename("C:\\Users\\x\\foto.png", "png")).toBe("foto.png");
    expect(sanitizeFilename("a\u0000b\u202Egnp.exe", "png")).toBe("abgnp.exe");
    expect(sanitizeFilename("x\u200By\uFEFF.jpg", "jpg")).toBe("xy.jpg");
    expect(sanitizeFilename("x".repeat(200), "png")).toHaveLength(120);
    expect(sanitizeFilename("  \u202E  ", "webp")).toBe("gambar.webp");
  });
});

// ---------------------------------------------------------------- rate limit

describe("reserveUploadSlot (§12.4, owner answer Q3)", () => {
  it("20 per hour per user; the 21st → 429, other users unaffected", async () => {
    await db.delete(rateLimits);
    for (let i = 0; i < 20; i += 1) {
      await expect(reserveUploadSlot(EDITOR2)).resolves.toBeUndefined();
    }
    const error = await rejection(reserveUploadSlot(EDITOR2));
    expect(error).toBeInstanceOf(UploadRateLimitedError);
    expect((error as UploadRateLimitedError).status).toBe(429);
    expect((error as UploadRateLimitedError).message).toBe(
      "Batas unggah tercapai (20 per jam). Coba lagi nanti.",
    );
    await expect(reserveUploadSlot(ADMIN)).resolves.toBeUndefined();
  });

  it("MEMBER → 403 without consuming a slot", async () => {
    await expect(reserveUploadSlot(MEMBER)).rejects.toBeInstanceOf(ForbiddenError);
    const rows = await db.select({ key: rateLimits.key }).from(rateLimits).where(eq(rateLimits.key, `media-upload:${MEMBER.id}`));
    expect(rows).toHaveLength(0);
  });
});

// ---------------------------------------------------------------- list

describe("listMedia", () => {
  it("search matches filename OR alt, and % / _ stay literal", async () => {
    const tag = `cari${Date.now()}`;
    await upload(EDITOR, `${tag}-100%.png`);
    await upload(EDITOR, `${tag}-biasa.png`);
    await upload(EDITOR, "lain.png", `${tag} di alt`);
    await upload(EDITOR, `${tag}_garis.png`);

    const all = await listMedia(EDITOR, { q: tag });
    expect(all.total).toBe(4);
    const percent = await listMedia(EDITOR, { q: `${tag}-100%` });
    expect(percent.items.map((i) => i.filename)).toEqual([`${tag}-100%.png`]);
    const percentOnly = await listMedia(EDITOR, { q: "%" });
    expect(percentOnly.items.every((i) => i.filename.includes("%"))).toBe(true);
    const underscore = await listMedia(EDITOR, { q: `${tag}_` });
    expect(underscore.items.map((i) => i.filename)).toEqual([`${tag}_garis.png`]);
  });

  it("tab counts ignore the search; total follows tab + search", async () => {
    const plain = await listMedia(EDITOR, {});
    const searched = await listMedia(EDITOR, { q: "tidak-ada-yang-cocok-xyz" });
    expect(searched.counts).toEqual(plain.counts);
    expect(searched.total).toBe(0);
    expect(plain.summary.images).toBe(plain.counts.gambar);
    expect(plain.summary.quotaBytes).toBe(10 * 1024 * 1024 * 1024);
  });

  it("'Tidak dipakai', the tab count and N× PAKAI agree (one usage definition)", async () => {
    const used = await upload();
    await insertCourseWithCover(used.id);
    await insertCourseWithCover(used.id);

    const list = await listMedia(EDITOR, { tampil: 240 });
    const unused = await listMedia(EDITOR, { saring: "tidak-dipakai", tampil: 240 });
    const usedItem = list.items.find((item) => item.id === used.id)!;
    expect(usedItem.usageCount).toBe(2);
    expect(unused.items.some((item) => item.id === used.id)).toBe(false);
    expect(unused.items.every((item) => item.usageCount === 0)).toBe(true);
    expect(unused.total).toBe(list.counts.tidakDipakai);
    expect(list.items.filter((i) => i.usageCount === 0)).toHaveLength(list.counts.tidakDipakai);
  });

  it("tampil caps the rows (24 by default), newest first", async () => {
    for (let i = 0; i < 26; i += 1) await upload();
    const first = await listMedia(EDITOR, {});
    expect(first.items).toHaveLength(24);
    expect(first.total).toBeGreaterThan(24);
    const more = await listMedia(EDITOR, { tampil: "48" });
    expect(more.items.length).toBeGreaterThan(24);
    const times = first.items.map((i) => i.createdAt);
    expect([...times].sort().reverse()).toEqual(times);
  });

  it("?aset= fills the detail panel; an unknown id gives null", async () => {
    const dto = await upload();
    expect((await listMedia(EDITOR, { aset: dto.id })).selected?.id).toBe(dto.id);
    expect(
      (await listMedia(EDITOR, { aset: "11111111-1111-4111-8111-111111111111" })).selected,
    ).toBeNull();
  });

  it("EDITOR sees assets of others, with the actions flags of decision 8", async () => {
    const adminAsset = await upload(ADMIN);
    const item = (await listMedia(EDITOR, { aset: adminAsset.id })).selected!;
    expect(item.actions).toEqual({ canEditAlt: false, canDelete: false });
  });

  it("MEMBER → 403", async () => {
    await expect(listMedia(MEMBER, {})).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("picker: images only, at most 48", async () => {
    await db.insert(mediaAssets).values({
      type: "VIDEO",
      storageKey: "videos/2026/12/00000000-0000-4000-8000-999999999999.mp4",
      filename: "video-netral.mp4",
      mimeType: "video/mp4",
      sizeBytes: 10,
      uploadedBy: EDITOR.id,
    });
    for (let i = 0; i < 30; i += 1) await upload();
    const picked = await listImagesForPicker(EDITOR, { q: "" });
    expect(picked.length).toBe(48);
    expect(picked.every((item) => item.type === "IMAGE")).toBe(true);
  });
});

// ---------------------------------------------------------------- alt

describe("updateAlt", () => {
  it("owner updates; media.update_alt audit; same value writes nothing", async () => {
    const dto = await upload();
    const updated = await updateAlt(EDITOR, dto.id, { altText: " Teks baru netral " });
    expect(updated.altText).toBe("Teks baru netral");
    await updateAlt(EDITOR, dto.id, { altText: "Teks baru netral" });
    const audit = await auditRows("media.update_alt", dto.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]!.before).toMatchObject({ altText: "Teks alternatif netral" });
    expect(audit[0]!.after).toMatchObject({ altText: "Teks baru netral" });
  });

  it("EDITOR on an ADMIN's asset → 403; ADMIN on an EDITOR's asset → ok", async () => {
    const adminAsset = await upload(ADMIN);
    await expect(updateAlt(EDITOR, adminAsset.id, { altText: "x" })).rejects.toBeInstanceOf(ForbiddenError);
    const editorAsset = await upload(EDITOR);
    await expect(updateAlt(ADMIN, editorAsset.id, { altText: "oleh admin" })).resolves.toMatchObject({
      altText: "oleh admin",
    });
  });

  it("unknown id → 404", async () => {
    await expect(
      updateAlt(EDITOR, "11111111-1111-4111-8111-111111111111", { altText: "x" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

// ---------------------------------------------------------------- delete

describe("deleteAsset", () => {
  it("in use → MediaInUseError 409 with the usage list; nothing deleted", async () => {
    const dto = await upload();
    const course = await insertCourseWithCover(dto.id, "PUBLISHED");
    const error = await rejection(deleteAsset(EDITOR, dto.id));
    expect(error).toBeInstanceOf(MediaInUseError);
    expect((error as MediaInUseError).status).toBe(409);
    expect((error as MediaInUseError).usages).toEqual([
      {
        kind: "COURSE_COVER",
        title: course.title,
        status: "PUBLISHED",
        href: `/cms/kursus/${course.id}`,
      },
    ]);
    expect(await getMediaDetail(EDITOR, { id: dto.id })).toMatchObject({ usageCount: 1 });
    expect(await auditRows("media.delete", dto.id)).toHaveLength(0);
  });

  it("EDITOR on an ADMIN's unused asset → 403, row stays", async () => {
    const dto = await upload(ADMIN);
    await expect(deleteAsset(EDITOR, dto.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getMediaDetail(EDITOR, { id: dto.id })).resolves.toBeDefined();
  });

  it("unused own asset → row and object gone, media.delete audit without key", async () => {
    const dto = await upload();
    const key = [...storageState.objects.keys()].at(-1)!;
    await deleteAsset(EDITOR, dto.id);
    await expect(getMediaDetail(EDITOR, { id: dto.id })).rejects.toBeInstanceOf(NotFoundError);
    expect(storageState.objects.has(key)).toBe(false);

    const audit = await auditRows("media.delete", dto.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]!.actorId).toBe(EDITOR.id);
    expect(audit[0]!.before).toEqual({
      id: dto.id,
      filename: dto.filename,
      altText: dto.altText,
    });
    expect(JSON.stringify(audit[0])).not.toContain("images/");
  });

  it("ADMIN deletes an EDITOR's unused asset", async () => {
    const dto = await upload(EDITOR);
    await expect(deleteAsset(ADMIN, dto.id)).resolves.toBeUndefined();
  });

  it("object delete fails after commit → still success, one log line without the key", async () => {
    const dto = await upload();
    const key = [...storageState.objects.keys()].at(-1)!;
    storageState.failDelete = true;
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(deleteAsset(EDITOR, dto.id)).resolves.toBeUndefined();
    await expect(getMediaDetail(EDITOR, { id: dto.id })).rejects.toBeInstanceOf(NotFoundError);
    expect(log).toHaveBeenCalledTimes(1);
    const line = String(log.mock.calls[0]![0]);
    expect(line).toContain(dto.id);
    expect(line).toContain("status=503");
    expect(line).not.toContain(key);
    expect(log.mock.calls[0]).toHaveLength(1);
  });

  it("unknown id → 404", async () => {
    await expect(
      deleteAsset(ADMIN, "11111111-1111-4111-8111-111111111111"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

// ---------------------------------------------------------------- serving

describe("getImageForServing", () => {
  it("not a UUID / unknown → null", async () => {
    expect(await getImageForServing("bukan-uuid")).toBeNull();
    expect(await getImageForServing("11111111-1111-4111-8111-111111111111")).toBeNull();
  });

  it("a VIDEO asset → null (images only)", async () => {
    const rows = await db
      .insert(mediaAssets)
      .values({
        type: "VIDEO",
        storageKey: "videos/2026/12/00000000-0000-4000-8000-888888888888.mp4",
        filename: "v.mp4",
        mimeType: "video/mp4",
        sizeBytes: 10,
        uploadedBy: EDITOR.id,
      })
      .returning({ id: mediaAssets.id });
    storageState.objects.set(
      "videos/2026/12/00000000-0000-4000-8000-888888888888.mp4",
      { body: new Uint8Array([1]), contentType: "video/mp4" },
    );
    expect(await getImageForServing(rows[0]!.id)).toBeNull();
  });

  it("memory driver → the stored bytes with the DB mime type", async () => {
    const dto = await upload();
    const served = await getImageForServing(dto.id);
    expect(served).toMatchObject({ kind: "bytes", contentType: "image/png" });
  });

  it("r2 driver → presigned GET, 1 hour, response type from the DB", async () => {
    const dto = await upload();
    storageState.driver = "r2";
    const served = await getImageForServing(dto.id);
    expect(served?.kind).toBe("redirect");
    expect(storageState.presigned.at(-1)!.opts).toEqual({
      expiresInSeconds: 3600,
      responseContentType: "image/png",
    });
  });

  it("storage not configured → StorageNotConfiguredError (route: 503)", async () => {
    const dto = await upload();
    storageState.configured = false;
    await expect(getImageForServing(dto.id)).rejects.toBeInstanceOf(StorageNotConfiguredError);
  });
});

// ---------------------------------------------------------------- logging

describe("describeErrorForLog (review PR 164)", () => {
  it("a DrizzleQueryError keeps name + SQLSTATE only — never the SQL parameters", async () => {
    const key = "images/2026/12/00000000-0000-4000-8000-123456789012.png";
    const error = new DrizzleQueryError(
      'insert into "media_assets" ("storage_key", "filename") values ($1, $2)',
      [key, "gambar.png"],
      Object.assign(new Error("duplicate key value violates unique constraint"), { code: "23505" }),
    );
    const line = describeErrorForLog(error);
    expect(line).toBe("DrizzleQueryError code=23505");
    expect(line).not.toContain(key);
    expect(line).not.toContain("insert into");
  });

  it("a real failed insert on a duplicate storage_key logs without the key", async () => {
    const dto = await upload();
    const [row] = await db
      .select({ storageKey: mediaAssets.storageKey })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, dto.id));
    const error = await rejection(
      db.insert(mediaAssets).values({
        type: "IMAGE",
        storageKey: row!.storageKey,
        filename: "dup.png",
        mimeType: "image/png",
        sizeBytes: 1,
        uploadedBy: EDITOR.id,
      }),
    );
    const line = describeErrorForLog(error);
    expect(line).toMatch(/^DrizzleQueryError code=23505$/);
    expect(line).not.toContain(row!.storageKey);
  });
});
