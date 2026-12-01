// Database access for the media module (card S1-06 §2).
//
// NEVER import this from another module — go through service.ts (ESLint).
// Explicit column lists only; storage_key leaves this file solely toward
// the service's storage calls, never toward a DTO.
import "server-only";

import { and, asc, count, desc, eq, inArray, not, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import type { Db } from "@/db/client";
import { auditLogs, courses, mediaAssets, users } from "@/db/schema";
import { NotFoundError } from "@/lib/errors";
import {
  MEDIA_UPLOAD_RATE_LIMIT,
  mediaUploadRateLimitKey,
  reserveAttempt,
  type AttemptReservation,
} from "@/lib/ratelimit";

import { MEDIA_PICKER_LIMIT, type MediaFilter, type MediaSort } from "./schema";
import {
  mediaAuditSummary,
  type MediaAssetRow,
  type MediaUsageRow,
} from "./serializer";

type DbTx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Executor = Db | DbTx;

export const ASSET_NOT_FOUND_MESSAGE = "Aset tidak ditemukan";

// ------------------------------------------------- usage: ONE definition
//
// Decision 9: usage is computed from its SOURCES, never from a counter
// column. Every source is listed in exactly these two places, side by side:
//   - usedSql: the predicate behind the "Tidak dipakai" tab/filter;
//   - selectMediaUsages: the rows behind "N× PAKAI", "Dipakai di" and the
//     delete gate.
// Today the only source is courses.cover_media_id. S1-07b adds
// lessons.content / courses.description to BOTH. The media-usage
// consistency test proves the two agree.
//
// media_assets.id is hand-qualified: interpolating the column in a
// single-table select renders a bare "id", which the subquery would bind
// to courses.id (STATUS 10 Nov lesson 1).
const usedSql = sql`exists (
  select 1 from ${courses} as used where used.cover_media_id = media_assets.id
)`;

export async function selectMediaUsages(
  mediaIds: string[],
  executor: Executor = db,
): Promise<MediaUsageRow[]> {
  if (mediaIds.length === 0) return [];
  const rows = await executor
    .select({
      mediaId: courses.coverMediaId,
      courseId: courses.id,
      courseTitle: courses.title,
      courseStatus: courses.status,
    })
    .from(courses)
    .where(inArray(courses.coverMediaId, mediaIds))
    .orderBy(asc(courses.title), asc(courses.id));
  return rows.map((row) => ({ ...row, mediaId: row.mediaId! }));
}

// ------------------------------------------------- reads

const assetColumns = {
  id: mediaAssets.id,
  type: mediaAssets.type,
  filename: mediaAssets.filename,
  mimeType: mediaAssets.mimeType,
  sizeBytes: mediaAssets.sizeBytes,
  width: mediaAssets.width,
  height: mediaAssets.height,
  durationSeconds: mediaAssets.durationSeconds,
  altText: mediaAssets.altText,
  uploadedBy: mediaAssets.uploadedBy,
  createdAt: mediaAssets.createdAt,
  uploaderName: users.name,
};

/** `%`, `_` and `\` typed by the user stay literal (ESCAPE '\'). */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function searchCondition(q: string): SQL | undefined {
  if (q === "") return undefined;
  const pattern = `%${escapeLike(q)}%`;
  return or(
    sql`${mediaAssets.filename} ilike ${pattern} escape '\\'`,
    sql`${mediaAssets.altText} ilike ${pattern} escape '\\'`,
  );
}

function filterCondition(filter: MediaFilter): SQL | undefined {
  switch (filter) {
    case "gambar":
      return eq(mediaAssets.type, "IMAGE");
    case "video":
      return eq(mediaAssets.type, "VIDEO");
    case "tidak-dipakai":
      return not(usedSql);
    case "semua":
      return undefined;
  }
}

function sortOrder(sort: MediaSort): SQL[] {
  switch (sort) {
    case "terlama":
      return [asc(mediaAssets.createdAt), asc(mediaAssets.id)];
    case "nama":
      return [asc(sql`lower(${mediaAssets.filename})`), asc(mediaAssets.id)];
    case "terbaru":
      return [desc(mediaAssets.createdAt), desc(mediaAssets.id)];
  }
}

/** 24a grid: tab + search, `limit` rows (24 … 240), plus the match total. */
export async function listMediaAssets(input: {
  q: string;
  filter: MediaFilter;
  sort: MediaSort;
  limit: number;
}): Promise<{ rows: MediaAssetRow[]; total: number }> {
  const where = and(filterCondition(input.filter), searchCondition(input.q));
  const [rows, totals] = await Promise.all([
    db
      .select(assetColumns)
      .from(mediaAssets)
      .innerJoin(users, eq(mediaAssets.uploadedBy, users.id))
      .where(where)
      .orderBy(...sortOrder(input.sort))
      .limit(input.limit),
    db.select({ value: count() }).from(mediaAssets).where(where),
  ]);
  return { rows, total: totals[0]?.value ?? 0 };
}

export type MediaCounts = {
  semua: number;
  gambar: number;
  video: number;
  tidakDipakai: number;
  totalBytes: number;
};

/** Tab counts (NOT narrowed by search) + the 24a summary line, one query. */
export async function countMediaAssets(): Promise<MediaCounts> {
  const rows = await db
    .select({
      semua: count(),
      gambar: sql<number>`count(*) filter (where ${mediaAssets.type} = 'IMAGE')`.mapWith(Number),
      video: sql<number>`count(*) filter (where ${mediaAssets.type} = 'VIDEO')`.mapWith(Number),
      tidakDipakai: sql<number>`count(*) filter (where not ${usedSql})`.mapWith(Number),
      totalBytes: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)`.mapWith(Number),
    })
    .from(mediaAssets);
  return (
    rows[0] ?? { semua: 0, gambar: 0, video: 0, tidakDipakai: 0, totalBytes: 0 }
  );
}

/** Cover picker (24d style): newest images only, capped (owner addition 4). */
export async function listImagesForPicker(q: string): Promise<MediaAssetRow[]> {
  return db
    .select(assetColumns)
    .from(mediaAssets)
    .innerJoin(users, eq(mediaAssets.uploadedBy, users.id))
    .where(and(eq(mediaAssets.type, "IMAGE"), searchCondition(q)))
    .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id))
    .limit(MEDIA_PICKER_LIMIT);
}

export async function findMediaAsset(
  id: string,
): Promise<MediaAssetRow | undefined> {
  const rows = await db
    .select(assetColumns)
    .from(mediaAssets)
    .innerJoin(users, eq(mediaAssets.uploadedBy, users.id))
    .where(eq(mediaAssets.id, id))
    .limit(1);
  return rows[0];
}

/** GET /media/{id}: IMAGE rows only (decision 1) — anything else is a miss. */
export async function findImageForServing(
  id: string,
): Promise<{ storageKey: string; mimeType: string } | undefined> {
  const rows = await db
    .select({ storageKey: mediaAssets.storageKey, mimeType: mediaAssets.mimeType })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, id), eq(mediaAssets.type, "IMAGE")))
    .limit(1);
  return rows[0];
}

// ------------------------------------------------- writes

/** §12.4: one atomic slot per upload request (owner answer Q3). */
export async function reserveUploadAttempt(
  userId: string,
): Promise<AttemptReservation> {
  return reserveAttempt(
    db,
    mediaUploadRateLimitKey(userId),
    MEDIA_UPLOAD_RATE_LIMIT.max,
    MEDIA_UPLOAD_RATE_LIMIT.windowSeconds,
  );
}

/** Row + `media.upload` audit in ONE transaction (decision 2, step 11). */
export async function insertImageAsset(input: {
  storageKey: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  altText: string;
  actorId: string;
}): Promise<string> {
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(mediaAssets)
      .values({
        type: "IMAGE",
        storageKey: input.storageKey,
        filename: input.filename,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        width: input.width,
        height: input.height,
        altText: input.altText,
        uploadedBy: input.actorId,
      })
      .returning({
        id: mediaAssets.id,
        filename: mediaAssets.filename,
        altText: mediaAssets.altText,
      });
    const row = inserted[0];
    if (!row) throw new Error("insertImageAsset: insert returned no row");

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.upload",
      entityType: "media_asset",
      entityId: row.id,
      before: null,
      after: mediaAuditSummary(row),
      ip: null,
    });
    return row.id;
  });
}

type LockedAsset = {
  id: string;
  filename: string;
  altText: string | null;
  uploadedBy: string;
  storageKey: string;
};

async function lockAsset(tx: DbTx, id: string): Promise<LockedAsset> {
  const rows = await tx
    .select({
      id: mediaAssets.id,
      filename: mediaAssets.filename,
      altText: mediaAssets.altText,
      uploadedBy: mediaAssets.uploadedBy,
      storageKey: mediaAssets.storageKey,
    })
    .from(mediaAssets)
    .where(eq(mediaAssets.id, id))
    .limit(1)
    .for("update");
  const row = rows[0];
  if (!row) throw new NotFoundError(ASSET_NOT_FOUND_MESSAGE);
  return row;
}

/**
 * Default alt text: lock → authorize (policy, after the re-read) → no
 * change = no write, no audit → update + `media.update_alt`.
 */
export async function updateAssetAlt(input: {
  id: string;
  altText: string;
  actorId: string;
  authorize: (asset: { uploadedBy: string }) => void;
}): Promise<void> {
  await db.transaction(async (tx) => {
    const current = await lockAsset(tx, input.id);
    input.authorize(current);
    if (current.altText === input.altText) return;

    await tx
      .update(mediaAssets)
      .set({ altText: input.altText })
      .where(eq(mediaAssets.id, input.id));
    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.update_alt",
      entityType: "media_asset",
      entityId: current.id,
      before: mediaAuditSummary(current),
      after: mediaAuditSummary({ ...current, altText: input.altText }),
      ip: null,
    });
  });
}

/**
 * Delete (decision 10), ONE transaction: lock the asset row → authorize →
 * recount usage INSIDE the lock (a cover being attached by another
 * transaction holds the FK lock, so it either committed before our count
 * or fails on RESTRICT after we commit) → `onInUse` throws 409 → delete +
 * `media.delete` audit. Returns the object key so the service can delete
 * the object AFTER commit.
 */
export async function deleteAssetRow(input: {
  id: string;
  actorId: string;
  authorize: (asset: { uploadedBy: string }) => void;
  onInUse: (usages: MediaUsageRow[]) => never;
}): Promise<{ storageKey: string }> {
  return db.transaction(async (tx) => {
    const current = await lockAsset(tx, input.id);
    input.authorize(current);

    const usages = await selectMediaUsages([current.id], tx);
    if (usages.length > 0) input.onInUse(usages);

    await tx.delete(mediaAssets).where(eq(mediaAssets.id, current.id));
    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.delete",
      entityType: "media_asset",
      entityId: current.id,
      before: mediaAuditSummary(current),
      after: null,
      ip: null,
    });
    return { storageKey: current.storageKey };
  });
}
