/*
 * Pure helpers of the media library screens (card S1-06; 24a–24d, 24t).
 * No directive, no React: server and client components both import them.
 */
import type { MediaAssetDTO, MediaUsageDTO } from "@/modules/media/service";
import type { MediaFilter, MediaSort } from "@/modules/media/schema";
import { MEDIA_PAGE_SIZE } from "@/modules/media/schema";

const DECIMAL = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const INTEGER = new Intl.NumberFormat("id-ID");

/** 1024-based, id-ID decimal comma: "184 KB", "1,4 GB" (asumsi 1). */
export function formatBytes(bytes: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const formatted = unit <= 1 ? INTEGER.format(Math.round(value)) : DECIMAL.format(value);
  return `${formatted} ${units[unit]}`;
}

export function formatCount(value: number): string {
  return INTEGER.format(value);
}

/** "1600×900 · 184 KB" (images) / "184 KB" when the size is unknown. */
export function mediaMetaLine(asset: Pick<MediaAssetDTO, "width" | "height" | "sizeBytes">): string {
  const size = formatBytes(asset.sizeBytes);
  return asset.width !== null && asset.height !== null
    ? `${asset.width}×${asset.height} · ${size}`
    : size;
}

export const MEDIA_TYPE_LABEL: Record<MediaAssetDTO["type"], string> = {
  IMAGE: "Gambar",
  VIDEO: "Video",
  DOCUMENT: "Dokumen",
};

/** "2× PAKAI" / "TIDAK DIPAKAI" (DOM lowercase-safe: rendered as is). */
export function usageBadgeText(count: number): string {
  return count > 0 ? `${count}× PAKAI` : "TIDAK DIPAKAI";
}

const COURSE_STATUS_SHORT: Record<MediaUsageDTO["status"], string> = {
  DRAFT: "DRAF",
  IN_REVIEW: "MENUNGGU",
  PUBLISHED: "TERBIT",
  ARCHIVED: "ARSIP",
};

/** 24a/24b usage row: owner kind pill + "SAMPUL · TERBIT". */
export function usageKindLabel(usage: MediaUsageDTO): string {
  return usage.kind === "COURSE_COVER" ? "Kursus" : "Konten";
}

export function usagePlaceLabel(usage: MediaUsageDTO): string {
  return `SAMPUL · ${COURSE_STATUS_SHORT[usage.status]}`;
}

export type MediaListState = {
  q: string;
  saring: MediaFilter;
  urut: MediaSort;
  tampil: number;
  aset?: string;
};

/** /cms/media URL with defaults dropped (the URL is the contract). */
export function mediaListHref(state: MediaListState): string {
  const params = new URLSearchParams();
  if (state.q !== "") params.set("q", state.q);
  if (state.saring !== "semua") params.set("saring", state.saring);
  if (state.urut !== "terbaru") params.set("urut", state.urut);
  if (state.tampil !== MEDIA_PAGE_SIZE) params.set("tampil", String(state.tampil));
  if (state.aset) params.set("aset", state.aset);
  const query = params.toString();
  return query === "" ? "/cms/media" : `/cms/media?${query}`;
}

/** The serving path of an asset (decision 1) — never an R2 URL. */
export function mediaSrc(id: string): string {
  return `/media/${id}`;
}
