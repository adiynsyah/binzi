// Contracts of the media module (card S1-06 §2). Pure Zod — no server
// imports — so the upload dialog, the alt-text form and the cover picker
// validate with the SAME rules as the server.
import { z } from "zod";

/** Decision 2: one image per request, ≤ 4 MB (Vercel body limit 4.5 MB). */
export const MEDIA_IMAGE_MAX_BYTES = 4 * 1024 * 1024;
/** Multipart overhead allowed on top of the file before formData() (413). */
export const MEDIA_UPLOAD_BODY_SLACK_BYTES = 64 * 1024;
/** Decision 3: refuse images wider or taller than this. */
export const MAX_IMAGE_DIMENSION = 8000;
export const ALT_TEXT_MAX = 125;
/** The original file name is a label only, cut to this many characters. */
export const MEDIA_FILENAME_MAX = 120;

/** 24a: 24 per "Muat 24 lagi", at most 240 shown. Clients never pick it. */
export const MEDIA_PAGE_SIZE = 24;
export const MEDIA_MAX_SHOWN = 240;
/** Owner addition 4: the cover picker shows the 48 newest; search for more. */
export const MEDIA_PICKER_LIMIT = 48;
/** 24a "… dari 10 GB" — display only (R2 plan size). */
export const MEDIA_QUOTA_BYTES = 10 * 1024 * 1024 * 1024;
export const MEDIA_SEARCH_MAX = 100;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MEDIA_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Per-file upload copy: 24c (4 MB variant) + owner-approved proposals. */
export const UPLOAD_MESSAGES = {
  tooLarge: "Maks. 4 MB untuk gambar. Perkecil dulu, atau unggah sebagai JPG.",
  notImage: "Hanya gambar JPG, PNG, atau WEBP.",
  unreadable:
    "File gambar ini tidak bisa dibaca. Simpan ulang sebagai JPG atau PNG.",
  tooWide: "Gambar maks. 8000 px per sisi. Perkecil dulu.",
  video: "Media library hanya menerima gambar JPG, PNG, atau WEBP.",
  altRequired: "Tulis teks alternatif dulu.",
  altTooLong: `Maks. ${ALT_TEXT_MAX} karakter.`,
  rateLimited: "Batas unggah tercapai (20 per jam). Coba lagi nanti.",
  missingFile: "Pilih satu file gambar.",
} as const;

/** Decision 5 / 24c: alt text is required, 1–125 after trimming. */
export const altTextField = z
  .string({ error: UPLOAD_MESSAGES.altRequired })
  .trim()
  .min(1, { error: UPLOAD_MESSAGES.altRequired })
  .max(ALT_TEXT_MAX, { error: UPLOAD_MESSAGES.altTooLong });

export const updateAltInput = z.strictObject({ altText: altTextField });
export type UpdateAltInput = z.infer<typeof updateAltInput>;

export const mediaIdInput = z.strictObject({
  id: z.string().regex(MEDIA_UUID_PATTERN),
});

export const MEDIA_FILTERS = [
  "semua",
  "gambar",
  "video",
  "tidak-dipakai",
] as const;
export type MediaFilter = (typeof MEDIA_FILTERS)[number];

export const MEDIA_SORTS = ["terbaru", "terlama", "nama"] as const;
export type MediaSort = (typeof MEDIA_SORTS)[number];

/** A repeated URL parameter arrives as an array: the first value wins. */
function firstValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

const searchField = z
  .preprocess(firstValue, z.string())
  .transform((value) => value.trim().slice(0, MEDIA_SEARCH_MAX))
  .catch("");

/** Round any request into 24, 48, … 240 ("Muat 24 lagi" steps). */
function shownCount(value: number): number {
  const steps = Math.ceil(value / MEDIA_PAGE_SIZE);
  return Math.min(Math.max(steps, 1) * MEDIA_PAGE_SIZE, MEDIA_MAX_SHOWN);
}

/**
 * The /cms/media URL contract (24a). Not strict (the URL may carry other
 * parameters); every field falls back to its default, so an unknown or
 * broken value is never a 400/500.
 */
export const mediaListQuery = z.object({
  q: searchField,
  saring: z.preprocess(firstValue, z.enum(MEDIA_FILTERS)).catch("semua"),
  urut: z.preprocess(firstValue, z.enum(MEDIA_SORTS)).catch("terbaru"),
  tampil: z
    .preprocess(firstValue, z.coerce.number().int().min(1))
    .transform(shownCount)
    .catch(MEDIA_PAGE_SIZE),
  /** The asset shown in the DETAIL ASET panel. */
  aset: z
    .preprocess(firstValue, z.string().regex(MEDIA_UUID_PATTERN))
    .optional()
    .catch(undefined),
});
export type MediaListQuery = z.infer<typeof mediaListQuery>;

/** GET /api/cms/media?jenis=gambar&q=… — the cover picker (images only). */
export const mediaPickerQuery = z.object({ q: searchField });
export type MediaPickerQuery = z.infer<typeof mediaPickerQuery>;
