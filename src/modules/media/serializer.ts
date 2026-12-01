// Explicit DTOs of the media module (card S1-06 §2). Pure: type imports
// only, so serializer.test.ts runs without a database.
//
// NEVER in a DTO: storage_key (the R2 object key), url, the uploader's id.
// Images reach the browser only through GET /media/{id}.
import type { mediaAssets } from "@/db/schema";

import type { MediaActions } from "./policy";

type MediaAssetColumns = typeof mediaAssets.$inferSelect;

export type MediaAssetRow = Pick<
  MediaAssetColumns,
  | "id"
  | "type"
  | "filename"
  | "mimeType"
  | "sizeBytes"
  | "width"
  | "height"
  | "durationSeconds"
  | "altText"
  | "uploadedBy"
  | "createdAt"
> & { uploaderName: string };

export type MediaAssetDTO = {
  id: string;
  type: MediaAssetColumns["type"];
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  altText: string | null;
  createdAt: string;
  uploaderName: string;
  usageCount: number;
  actions: MediaActions;
};

export function toMediaAssetDTO(
  row: MediaAssetRow,
  usageCount: number,
  actions: MediaActions,
): MediaAssetDTO {
  return {
    id: row.id,
    type: row.type,
    filename: row.filename,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    width: row.width,
    height: row.height,
    durationSeconds: row.durationSeconds,
    altText: row.altText,
    createdAt: row.createdAt.toISOString(),
    uploaderName: row.uploaderName,
    usageCount,
    actions: { canEditAlt: actions.canEditAlt, canDelete: actions.canDelete },
  };
}

/** One place an asset is used (decision 9). Course covers for now. */
export type MediaUsageRow = {
  mediaId: string;
  courseId: string;
  courseTitle: string;
  courseStatus: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
};

export type MediaUsageDTO = {
  kind: "COURSE_COVER";
  title: string;
  status: MediaUsageRow["courseStatus"];
  href: string;
};

export function toMediaUsageDTO(row: MediaUsageRow): MediaUsageDTO {
  return {
    kind: "COURSE_COVER",
    title: row.courseTitle,
    status: row.courseStatus,
    href: `/cms/kursus/${row.courseId}`,
  };
}

export type MediaDetailDTO = MediaAssetDTO & { usages: MediaUsageDTO[] };

/** Audit before/after payloads (decision 11): no object key, no URL. */
export function mediaAuditSummary(row: {
  id: string;
  filename: string;
  altText: string | null;
}): { id: string; filename: string; altText: string | null } {
  return { id: row.id, filename: row.filename, altText: row.altText };
}
