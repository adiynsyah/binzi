// The ONLY public door of the media module (card S1-06 §2). Routes and
// other modules import functions and DTO types from here — never
// queries.ts, policy.ts or serializer.ts.
//
// Guard order (src/modules/README.md): role first, then input parsing.
//
// Secrets: object keys and presigned URLs never reach a DTO, an audit row
// or a log line. A-17's StorageRequestError carries the key in its MESSAGE,
// so failures are logged through logStorageFailure (name/operation/status
// only).
import "server-only";

import { DrizzleQueryError } from "drizzle-orm/errors";

import { NotFoundError, PayloadTooLargeError } from "@/lib/errors";
import {
  getStorage,
  isStorageConfigured,
  StorageNotConfiguredError,
  StorageRequestError,
} from "@/lib/storage";

import {
  MediaInUseError,
  UploadRateLimitedError,
  mediaFieldError,
} from "./errors";
import { hasImageSignature, sniffImage } from "./image-sniff";
import {
  assertCanDelete,
  assertCanEditAlt,
  assertCanUseMedia,
  mediaActionsFor,
  type MediaActor,
} from "./policy";
import * as mediaQueries from "./queries";
import {
  altTextField,
  MAX_IMAGE_DIMENSION,
  MEDIA_FILENAME_MAX,
  MEDIA_IMAGE_MAX_BYTES,
  MEDIA_QUOTA_BYTES,
  MEDIA_UUID_PATTERN,
  mediaIdInput,
  mediaListQuery,
  mediaPickerQuery,
  updateAltInput,
  UPLOAD_MESSAGES,
  type MediaListQuery,
} from "./schema";
import {
  toMediaAssetDTO,
  toMediaUsageDTO,
  type MediaAssetDTO,
  type MediaAssetRow,
  type MediaDetailDTO,
  type MediaUsageDTO,
} from "./serializer";

export type { MediaActor, MediaAssetDTO, MediaDetailDTO, MediaUsageDTO };
export { MediaInUseError, UploadRateLimitedError, StorageNotConfiguredError };

/** Presigned GET window behind /media/{id} (decision 1): 1 hour. */
export const MEDIA_SERVE_EXPIRES_SECONDS = 3600;

export type MediaListDTO = {
  items: MediaAssetDTO[];
  /** Rows matching tab + search (the "dari total" of "N dari total"). */
  total: number;
  counts: { semua: number; gambar: number; video: number; tidakDipakai: number };
  summary: { images: number; videos: number; totalBytes: number; quotaBytes: number };
  query: MediaListQuery;
  /** The DETAIL ASET panel (?aset=), null when none or unknown. */
  selected: MediaDetailDTO | null;
};

export type ImageServing =
  | { kind: "redirect"; url: string }
  | { kind: "bytes"; body: Uint8Array; contentType: string };

/**
 * A log-safe description of any error thrown on a media path. A-17's
 * StorageRequestError embeds the object key in its MESSAGE, so storage
 * errors keep name/operation/status only. drizzle's DrizzleQueryError
 * message carries the SQL AND its parameters (storage_key included), so it
 * keeps name + the driver's SQLSTATE code only (review PR 164). Other
 * errors keep name + message (domain errors carry no keys or URLs).
 */
export function describeErrorForLog(error: unknown): string {
  if (error instanceof StorageRequestError) {
    return `${error.name} op=${error.operation} status=${error.status ?? "network"}`;
  }
  if (error instanceof DrizzleQueryError) {
    const cause = error.cause as { code?: unknown } | undefined;
    const code = typeof cause?.code === "string" ? cause.code : "unknown";
    // Literal label: DrizzleQueryError leaves `name` as "Error".
    return `DrizzleQueryError code=${code}`;
  }
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return typeof error;
}

/** One log line, no key, no URL. */
function logStorageFailure(context: string, assetId: string | null, error: unknown): void {
  console.error(`[media] ${context} asset=${assetId ?? "-"} ${describeErrorForLog(error)}`);
}

/** Upload route, BEFORE the body is read (card §2): 500 when unset. */
export function assertStorageReady(): void {
  if (!isStorageConfigured()) throw new StorageNotConfiguredError();
}

function usageCounts(rows: { mediaId: string }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.mediaId, (counts.get(row.mediaId) ?? 0) + 1);
  return counts;
}

async function toAssetDTOs(actor: MediaActor, rows: MediaAssetRow[]): Promise<MediaAssetDTO[]> {
  const usages = await mediaQueries.selectMediaUsages(rows.map((row) => row.id));
  const counts = usageCounts(usages);
  return rows.map((row) =>
    toMediaAssetDTO(row, counts.get(row.id) ?? 0, mediaActionsFor(actor, row)),
  );
}

async function detailOf(actor: MediaActor, row: MediaAssetRow): Promise<MediaDetailDTO> {
  const usages = await mediaQueries.selectMediaUsages([row.id]);
  return {
    ...toMediaAssetDTO(row, usages.length, mediaActionsFor(actor, row)),
    usages: usages.map(toMediaUsageDTO),
  };
}

// ---------------------------------------------------------------- reads

/** /cms/media (24a). EDITOR+; role before parsing. */
export async function listMedia(actor: MediaActor, rawQuery: unknown): Promise<MediaListDTO> {
  assertCanUseMedia(actor);
  const query = mediaListQuery.parse(rawQuery ?? {});

  const [{ rows, total }, counts, selectedRow] = await Promise.all([
    mediaQueries.listMediaAssets({
      q: query.q,
      filter: query.saring,
      sort: query.urut,
      limit: query.tampil,
    }),
    mediaQueries.countMediaAssets(),
    query.aset ? mediaQueries.findMediaAsset(query.aset) : Promise.resolve(undefined),
  ]);

  return {
    items: await toAssetDTOs(actor, rows),
    total,
    counts: {
      semua: counts.semua,
      gambar: counts.gambar,
      video: counts.video,
      tidakDipakai: counts.tidakDipakai,
    },
    summary: {
      images: counts.gambar,
      videos: counts.video,
      totalBytes: counts.totalBytes,
      quotaBytes: MEDIA_QUOTA_BYTES,
    },
    query,
    selected: selectedRow ? await detailOf(actor, selectedRow) : null,
  };
}

/** Cover picker: images only, 48 newest (owner addition 4). EDITOR+. */
export async function listImagesForPicker(
  actor: MediaActor,
  rawQuery: unknown,
): Promise<MediaAssetDTO[]> {
  assertCanUseMedia(actor);
  const { q } = mediaPickerQuery.parse(rawQuery ?? {});
  return toAssetDTOs(actor, await mediaQueries.listImagesForPicker(q));
}

/** Detail + "Dipakai di". EDITOR+ sees every asset (decision 8). */
export async function getMediaDetail(actor: MediaActor, input: unknown): Promise<MediaDetailDTO> {
  assertCanUseMedia(actor);
  const { id } = mediaIdInput.parse(input);
  const row = await mediaQueries.findMediaAsset(id);
  if (!row) throw new NotFoundError(mediaQueries.ASSET_NOT_FOUND_MESSAGE);
  return detailOf(actor, row);
}

/**
 * GET /media/{id} (decisions 1 & 14). Public: an unguessable UUID of an
 * IMAGE row is the whole capability. Not a UUID / unknown / not an image
 * → null (404). Storage unconfigured → StorageNotConfiguredError (503).
 */
export async function getImageForServing(id: string): Promise<ImageServing | null> {
  if (!MEDIA_UUID_PATTERN.test(id)) return null;
  if (!isStorageConfigured()) throw new StorageNotConfiguredError();

  const row = await mediaQueries.findImageForServing(id);
  if (!row) return null;

  const storage = getStorage();
  if (storage.driver === "memory") {
    const object = storage.readObject(row.storageKey);
    if (!object) return null;
    return { kind: "bytes", body: object.body, contentType: row.mimeType };
  }
  const url = await storage.presignGet(row.storageKey, {
    expiresInSeconds: MEDIA_SERVE_EXPIRES_SECONDS,
    responseContentType: row.mimeType,
  });
  return { kind: "redirect", url };
}

// ---------------------------------------------------------------- upload

/**
 * §12.4 upload limit (owner answer Q3): role, then ONE atomic slot per
 * request — called by the route BEFORE formData(), success or not.
 */
export async function reserveUploadSlot(actor: MediaActor): Promise<void> {
  assertCanUseMedia(actor);
  const reservation = await mediaQueries.reserveUploadAttempt(actor.id);
  if (!reservation.allowed) {
    throw new UploadRateLimitedError(UPLOAD_MESSAGES.rateLimited);
  }
}

/** Label only (decision 3): basename, no control/format chars, ≤ 120. */
export function sanitizeFilename(raw: string, ext: string): string {
  const base = raw.split(/[/\\]/).pop() ?? "";
  // \p{Cc} control and \p{Cf} format characters (e.g. U+202E RLO, which
  // can make "gnp.exe" render as "exe.png") — owner addition 5.
  const cleaned = base.replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
  const cut = Array.from(cleaned).slice(0, MEDIA_FILENAME_MAX).join("").trim();
  return cut === "" ? `gambar.${ext}` : cut;
}

/**
 * Upload one image (decision 2). Order: role → size → sniff → dimensions
 * → alt → putObject → row + audit in one transaction. The object is
 * written only after every check passed; a failed insert removes it again
 * (best effort, logged without the key) — never a row without an object.
 */
export async function uploadImage(
  actor: MediaActor,
  input: { bytes: Uint8Array; filename: string; altText: unknown },
): Promise<MediaAssetDTO> {
  assertCanUseMedia(actor);

  if (input.bytes.byteLength > MEDIA_IMAGE_MAX_BYTES) {
    throw new PayloadTooLargeError(UPLOAD_MESSAGES.tooLarge);
  }
  const image = sniffImage(input.bytes);
  if (!image) {
    throw mediaFieldError(
      "file",
      hasImageSignature(input.bytes) ? UPLOAD_MESSAGES.unreadable : UPLOAD_MESSAGES.notImage,
    );
  }
  if (image.width > MAX_IMAGE_DIMENSION || image.height > MAX_IMAGE_DIMENSION) {
    throw mediaFieldError("file", UPLOAD_MESSAGES.tooWide);
  }
  const alt = altTextField.safeParse(input.altText);
  if (!alt.success) {
    throw mediaFieldError("altText", alt.error.issues[0]?.message ?? UPLOAD_MESSAGES.altRequired);
  }

  const storage = getStorage();
  const storageKey = storage.buildObjectKey("images", image.ext);
  await storage.putObject(storageKey, input.bytes, image.mime);

  let id: string;
  try {
    id = await mediaQueries.insertImageAsset({
      storageKey,
      filename: sanitizeFilename(input.filename, image.ext),
      mimeType: image.mime,
      sizeBytes: input.bytes.byteLength,
      width: image.width,
      height: image.height,
      altText: alt.data,
      actorId: actor.id,
    });
  } catch (error) {
    try {
      await storage.deleteObject(storageKey);
    } catch (cleanupError) {
      logStorageFailure("upload cleanup failed", null, cleanupError);
    }
    throw error;
  }

  const row = await mediaQueries.findMediaAsset(id);
  if (!row) throw new Error("uploadImage: inserted row not found");
  return toMediaAssetDTO(row, 0, mediaActionsFor(actor, row));
}

// ---------------------------------------------------------------- mutations

/** Default alt text of an asset (24a). Owner or ADMIN+ (decision 8). */
export async function updateAlt(
  actor: MediaActor,
  id: string,
  input: unknown,
): Promise<MediaDetailDTO> {
  assertCanUseMedia(actor);
  const { altText } = updateAltInput.parse(input);
  await mediaQueries.updateAssetAlt({
    id,
    altText,
    actorId: actor.id,
    authorize: (asset) => assertCanEditAlt(actor, asset),
  });
  return getMediaDetail(actor, { id });
}

/**
 * Delete one asset (decision 10). Transaction first (lock, owner check,
 * usage recount → 409, row + audit); the object goes AFTER commit. A
 * failed object delete is logged (no key) and the answer stays success —
 * orphan objects are swept in round 2.
 */
export async function deleteAsset(actor: MediaActor, id: string): Promise<void> {
  assertCanUseMedia(actor);
  const { storageKey } = await mediaQueries.deleteAssetRow({
    id,
    actorId: actor.id,
    authorize: (asset) => assertCanDelete(actor, asset),
    onInUse: (usages) => {
      throw new MediaInUseError(usages.map(toMediaUsageDTO));
    },
  });

  try {
    await getStorage().deleteObject(storageKey);
  } catch (error) {
    logStorageFailure("deleteObject after commit failed", id, error);
  }
}
