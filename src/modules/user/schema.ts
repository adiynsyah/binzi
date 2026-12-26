// Zod input contracts for the user module (A-08).
//
// This file MAY be imported from outside the module — including client
// forms: it is the shared input contract. Keep it pure Zod with no server
// imports (no "server-only", no db) so it stays safe in a client bundle.
//
// strictObject everywhere: payloads carrying keys the contract does not know
// (role, status, email, ...) are rejected instead of silently stripped.
import { z } from "zod";

export const getUserInput = z.strictObject({
  userId: z.string().min(1, "ID pengguna wajib diisi"),
});

// Name rules shared by every profile-name contract below (card S5-05 §4.1):
// trim + required + 128 max, with the signup messages.
const nameField = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(128, "Nama maksimal 128 karakter");

// Profile fields the owner may change. Deliberately WITHOUT image (avatar
// goes through the media/R2 flow in a later sprint) and without any
// privileged field (role/status/email are server-managed).
export const updateProfileInput = z.strictObject({
  userId: z.string().min(1, "ID pengguna wajib diisi"),
  name: nameField,
  // Optional: omit to keep the current value, null to clear it.
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/, "Nomor telepon tidak valid")
    .nullish(),
});

// The /profil name form's contract (card S5-05): name ONLY. There is no
// userId to choose — the route writes to the SESSION user's id — so any
// other key (userId, phone, role, email, image) is rejected, never
// silently stripped.
export const updateNameInput = z.strictObject({
  name: nameField,
});

// Card S6-05: PUT /api/user/research-consent. The choice ONLY — the time is
// the server's, and the target is the session user — so any other key
// (consentAt, userId, …) is a 400, never silently stripped.
export const researchConsentInput = z.strictObject({
  granted: z.boolean(),
});

/** The one consent sentence (card S6-05 copy), shared by the sign-up box
 *  and the /profil "Penelitian" box so the two can never drift. */
export const RESEARCH_CONSENT_LABEL =
  "Boleh pakai data belajar saya, tanpa nama, untuk penelitian ahli gizi BINZI. Tidak wajib; bisa diubah kapan saja di Profil.";

// ------------------------------------------------ card S5-06 CMS users

/** Every assignable role, in rank order — equal to userRoleEnum.enumValues
 *  (asserted in schema.test.ts; this file stays free of db imports). */
export const USER_ROLES = ["MEMBER", "EDITOR", "ADMIN", "SUPER_ADMIN"] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

/** UI labels (PRD §3.2 v1.4): EDITOR is "Ahli gizi". */
export const USER_ROLE_LABELS: Record<UserRoleValue, string> = {
  MEMBER: "Member",
  EDITOR: "Ahli gizi",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super admin",
};

/** 403 message for a missing role. Lower-cased so only EDITOR changes
 *  wording ("ahli gizi"); admin/member stay as the hardcoded messages. */
export function roleRequiredMessage(role: UserRoleValue): string {
  return `Aksi ini memerlukan peran ${USER_ROLE_LABELS[role].toLowerCase()}`;
}

/** One line per role in the change-role dialog (25c copy). */
export const USER_ROLE_DESCRIPTIONS: Record<UserRoleValue, string> = {
  MEMBER: "Belajar, mengerjakan quiz, melihat Nilai Saya.",
  EDITOR:
    "Menulis artikel & kursus sebagai draf, mengirim untuk persetujuan. Tidak bisa menerbitkan.",
  ADMIN: "Menyetujui & menerbitkan, kelola kategori, media, pengguna.",
  SUPER_ADMIN: "Semua di atas + ubah peran, pengaturan sistem, audit log.",
};

/** Mandatory admin reason (25d copy for empty; bounds as in A7). */
export const reasonField = z
  .string()
  .trim()
  .min(1, "Isi alasan untuk melanjutkan.")
  .min(10, "Alasan minimal 10 karakter.")
  .max(1000, "Maksimal 1000 karakter.");

export const changeRoleInput = z.strictObject({
  role: z.enum(USER_ROLES),
  reason: reasonField,
});

export const setStatusInput = z.strictObject({
  status: z.enum(["SUSPENDED", "ACTIVE"]),
  reason: reasonField,
});

/** Better Auth ids and seeded UUIDs. Checked by the page and the routes
 *  BEFORE the service (anything else is a 404). */
export const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export const userIdInput = z.strictObject({
  userId: z.string().regex(USER_ID_PATTERN),
});

export const USER_LIST_FILTERS = [
  "semua",
  "member",
  "staf",
  "belum-verifikasi",
  "nonaktif",
] as const;
export type UserListFilter = (typeof USER_LIST_FILTERS)[number];

export const USER_LIST_SORTS = ["aktif", "daftar"] as const;
export type UserListSort = (typeof USER_LIST_SORTS)[number];

/** The search box's bound — longer input is cut, never rejected. */
export const USER_SEARCH_MAX = 100;

/** A repeated URL parameter arrives as an array: the first value wins. */
function firstValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * The /cms/pengguna URL contract (card S5-06 decision 7). NOT strict — the
 * URL may carry other parameters — and every field falls back to its
 * default through .catch(), so a broken or unknown value is never a
 * 400/500. Page size is the server's (CMS_TABLE_PAGE_SIZE), never the
 * client's.
 */
export const listUsersQuery = z.object({
  q: z
    .preprocess(firstValue, z.string())
    .transform((value) => value.trim().slice(0, USER_SEARCH_MAX))
    .catch(""),
  saring: z.preprocess(firstValue, z.enum(USER_LIST_FILTERS)).catch("semua"),
  urut: z.preprocess(firstValue, z.enum(USER_LIST_SORTS)).catch("aktif"),
  halaman: z
    .preprocess(firstValue, z.coerce.number().int().min(1))
    .catch(1),
});

export type ListUsersQuery = z.infer<typeof listUsersQuery>;
export type ChangeRoleInput = z.infer<typeof changeRoleInput>;
export type SetStatusInput = z.infer<typeof setStatusInput>;

export type GetUserInput = z.infer<typeof getUserInput>;
export type UpdateProfileInput = z.infer<typeof updateProfileInput>;
export type UpdateNameInput = z.infer<typeof updateNameInput>;
export type ResearchConsentInput = z.infer<typeof researchConsentInput>;
