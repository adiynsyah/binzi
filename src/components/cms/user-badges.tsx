/*
 * Role + status pills of the CMS user pages (card S5-06 §9, screens
 * 25a/25b/25t). Server-safe plain components, token classes only. The
 * Admin/Super admin pill's outline is a proposal — the design draws no
 * staff pill above Ahli gizi.
 *
 * Also home of `userListHref`, the /cms/pengguna URL builder shared by the
 * server list and the client sort control (no directive here, so both can
 * import it).
 */
import { cn } from "@/lib/utils";
import {
  USER_ROLE_LABELS,
  type UserListFilter,
  type UserListSort,
  type UserRoleValue,
} from "@/modules/user/schema";

const PILL = "inline-flex shrink-0 items-center rounded-pill px-2.5 py-0.5 text-xs font-bold whitespace-nowrap";

const ROLE_CLASSES: Record<UserRoleValue, string> = {
  MEMBER: "bg-fill text-text-nav",
  EDITOR: "bg-cycle-tint text-cycle-tint-text",
  ADMIN: "border border-border-strong bg-surface-2 text-text",
  SUPER_ADMIN: "border border-border-strong bg-surface-2 text-text",
};

export function RolePill({ role, className }: { role: UserRoleValue; className?: string }) {
  return <span className={cn(PILL, ROLE_CLASSES[role], className)}>{USER_ROLE_LABELS[role]}</span>;
}

export type UserStatusKind = "aktif" | "belum-verifikasi" | "nonaktif";

/** Nonaktif wins over Belum verifikasi (§9). */
export function userStatusKind(user: {
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  emailVerified: boolean;
}): UserStatusKind {
  if (user.status !== "ACTIVE") return "nonaktif";
  return user.emailVerified ? "aktif" : "belum-verifikasi";
}

export const USER_STATUS_LABELS: Record<UserStatusKind, string> = {
  aktif: "Aktif",
  "belum-verifikasi": "Belum verifikasi",
  nonaktif: "Nonaktif",
};

const STATUS_CLASSES: Record<UserStatusKind, string> = {
  aktif: "bg-success-tint text-success-tint-text",
  "belum-verifikasi": "bg-pending-tint text-pending-tint-text",
  nonaktif: "bg-fill text-text-muted",
};

export function StatusPill({ kind, className }: { kind: UserStatusKind; className?: string }) {
  return <span className={cn(PILL, STATUS_CLASSES[kind], className)}>{USER_STATUS_LABELS[kind]}</span>;
}

// /cms/pengguna URL builder (card S5-06 §9). Defaults are omitted, so the
// plain list stays /cms/pengguna; `halaman` is only written when > 1.
export type UserListLinkState = {
  q: string;
  saring: UserListFilter;
  urut: UserListSort;
};

export function userListHref(state: UserListLinkState, halaman = 1): string {
  const params = new URLSearchParams();
  if (state.q !== "") params.set("q", state.q);
  if (state.saring !== "semua") params.set("saring", state.saring);
  if (state.urut !== "aktif") params.set("urut", state.urut);
  if (halaman > 1) params.set("halaman", String(halaman));
  const query = params.toString();
  return query === "" ? "/cms/pengguna" : `/cms/pengguna?${query}`;
}
