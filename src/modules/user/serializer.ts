// Explicit serialization for the user domain (PRD §12.6, V-01/V-05 note).
//
// Module-internal: consumers outside the module get DTO types re-exported
// from service.ts (`import type { PublicUserDTO } from "@/modules/user/service"`).
//
// Rules:
// - One DTO per audience — never a single "complete" DTO:
//     toPublicUserDTO  → unconstrained contexts (article byline, reviewer).
//     toUserPrivateDTO → the owner's own profile, or ADMIN+ views.
// - JSON-safe: dates are serialized to ISO 8601 strings (null stays null).
// - Both functions build a fresh object from an explicit allowlist, so any
//   column not listed (deletedAt, updatedAt, ...) can never leave the module
//   even if a future query starts selecting it.
//
// This file imports the db schema as types only and must stay free of any
// runtime db import, so serializer tests run without DATABASE_URL.
import type { users } from "@/db/schema";

/** Fields queries may fetch for serialization — deliberately excluding
 *  deletedAt/updatedAt, which never even reach the serializers. */
export type UserRow = Pick<
  typeof users.$inferSelect,
  | "id"
  | "name"
  | "email"
  | "emailVerified"
  | "image"
  | "phone"
  | "role"
  | "status"
  | "lastLoginAt"
  | "createdAt"
>;

/** Columns the public query selects — exactly what the public DTO needs. */
export type PublicUserRow = Pick<UserRow, "id" | "name" | "image">;

// DTOs are JSON-safe by rule: dates leave the module as ISO 8601 strings
// (null stays null), never as Date objects.
export type PublicUserDTO = {
  id: string;
  name: string;
  image: string | null;
};

export type UserPrivateDTO = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  phone: string | null;
  role: UserRow["role"];
  status: UserRow["status"];
  lastLoginAt: string | null;
  createdAt: string;
};

export function toPublicUserDTO(row: PublicUserRow): PublicUserDTO {
  return {
    id: row.id,
    name: row.name,
    image: row.image,
  };
}

export function toUserPrivateDTO(row: UserRow): UserPrivateDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified,
    image: row.image,
    phone: row.phone,
    role: row.role,
    status: row.status,
    lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Row shape produced by findAccountSecurity (queries.ts, card S5-05):
 *  per-provider presence + whether that provider row carries a password —
 *  already a boolean computed in SQL, so the hash never leaves the db. */
export type AccountSecurityRow = {
  providers: { providerId: string; hasPassword: boolean }[];
  activeSessionCount: number;
};

/** The /profil Keamanan summary (card S5-05 §4.3): hasPassword means a
 *  credential row with a password actually SET (a null-password credential
 *  row — a Google-only account that never created one — stays false);
 *  activeSessionCount includes the device asking. */
export type AccountSecurityDTO = {
  hasPassword: boolean;
  googleLinked: boolean;
  activeSessionCount: number;
};

export function toAccountSecurityDTO(
  row: AccountSecurityRow,
): AccountSecurityDTO {
  return {
    hasPassword: row.providers.some(
      (provider) => provider.providerId === "credential" && provider.hasPassword,
    ),
    googleLinked: row.providers.some(
      (provider) => provider.providerId === "google",
    ),
    activeSessionCount: row.activeSessionCount,
  };
}

// ------------------------------------------- card S6-05 research consent

/** Row shape of the two consent columns (null pair = never asked). */
export type ResearchConsentRow = {
  researchConsent: boolean | null;
  researchConsentAt: Date | null;
};

/** `granted: null` = never asked (the /belajar prompt shows); otherwise
 *  the latest choice and the server time it was made, as ISO. */
export type ResearchConsentDTO = {
  granted: boolean | null;
  changedAt: string | null;
};

export function toResearchConsentDTO(
  row: ResearchConsentRow,
): ResearchConsentDTO {
  // The DB CHECK keeps the pair together; a half-filled row cannot exist,
  // but the DTO still never reports a choice without its time.
  if (row.researchConsent === null || row.researchConsentAt === null) {
    return { granted: null, changedAt: null };
  }
  return {
    granted: row.researchConsent,
    changedAt: row.researchConsentAt.toISOString(),
  };
}

// ------------------------------------------------ card S5-06 CMS users

type Role = UserRow["role"];
type Status = UserRow["status"];

const ROLE_VALUES: readonly Role[] = ["MEMBER", "EDITOR", "ADMIN", "SUPER_ADMIN"];

export type UserListCountsRow = {
  semua: number;
  member: number;
  staf: number;
  belumVerifikasi: number;
  nonaktif: number;
  mingguIni: number;
};

/** One users row of the CMS list, aggregates computed in SQL. */
export type UserListItemRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
  emailVerified: boolean;
  hasPassword: boolean;
  hasGoogle: boolean;
  courseCount: number;
  completedCount: number;
  lastActiveAt: Date | null;
};

export type UserDetailRow = UserListItemRow & { createdAt: Date };

export type UserHistoryRow = {
  action: string;
  actorName: string | null;
  createdAt: Date;
  reason: string | null;
  fromRole: string | null;
  toRole: string | null;
};

export type LoginMethodsDTO = { password: boolean; google: boolean };

/** CMS list row (25a/25t) — staff audience; no phone, image, timestamps
 *  other than lastActiveAt, or any secret. */
export type UserListItemDTO = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
  emailVerified: boolean;
  loginMethods: LoginMethodsDTO;
  courseCount: number;
  completedCount: number;
  lastActiveAt: string | null;
};

export type UserListPageDTO = {
  counts: UserListCountsRow;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: UserListItemDTO[];
};

export type UserHistoryAction =
  | "user.role_change"
  | "user.suspend"
  | "user.reactivate"
  | "user.sessions_revoke"
  | "attempt.reset";

const HISTORY_ACTIONS: readonly UserHistoryAction[] = [
  "user.role_change",
  "user.suspend",
  "user.reactivate",
  "user.sessions_revoke",
  "attempt.reset",
];

/** One "Riwayat admin" line — the actor's NAME only, never their id. */
export type UserHistoryEntryDTO = {
  action: UserHistoryAction;
  actorName: string | null;
  createdAt: string;
  reason: string | null;
  /** Only on user.role_change; null otherwise. */
  fromRole: Role | null;
  toRole: Role | null;
};

export type UserCapabilitiesDTO = {
  changeRole: boolean;
  suspend: boolean;
  reactivate: boolean;
  revokeSessions: boolean;
  locked: "SELF" | "RANK" | null;
};

/** CMS detail (25b) — staff audience. */
export type UserDetailDTO = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: Role;
  status: Status;
  createdAt: string;
  lastActiveAt: string | null;
  loginMethods: LoginMethodsDTO;
  activeSessionCount: number;
  courseCount: number;
  completedCount: number;
  isSelf: boolean;
  capabilities: UserCapabilitiesDTO;
  history: UserHistoryEntryDTO[];
};

export function toUserListItemDTO(row: UserListItemRow): UserListItemDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    emailVerified: row.emailVerified,
    loginMethods: { password: row.hasPassword, google: row.hasGoogle },
    courseCount: row.courseCount,
    completedCount: row.completedCount,
    lastActiveAt: row.lastActiveAt?.toISOString() ?? null,
  };
}

function asRole(value: string | null): Role | null {
  return ROLE_VALUES.find((role) => role === value) ?? null;
}

/** Allowlisted actions only; anything else (attempt_report.reject, a
 *  future action) is dropped, never forwarded. */
export function toUserHistoryDTO(
  rows: readonly UserHistoryRow[],
): UserHistoryEntryDTO[] {
  const entries: UserHistoryEntryDTO[] = [];
  for (const row of rows) {
    const action = HISTORY_ACTIONS.find((known) => known === row.action);
    if (action === undefined) continue;
    const isRoleChange = action === "user.role_change";
    entries.push({
      action,
      actorName: row.actorName,
      createdAt: row.createdAt.toISOString(),
      reason: row.reason,
      fromRole: isRoleChange ? asRole(row.fromRole) : null,
      toRole: isRoleChange ? asRole(row.toRole) : null,
    });
  }
  return entries;
}

export function toUserDetailDTO(input: {
  row: UserDetailRow;
  activeSessionCount: number;
  isSelf: boolean;
  capabilities: UserCapabilitiesDTO;
  history: readonly UserHistoryRow[];
}): UserDetailDTO {
  const { row } = input;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified,
    role: row.role,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    lastActiveAt: row.lastActiveAt?.toISOString() ?? null,
    loginMethods: { password: row.hasPassword, google: row.hasGoogle },
    activeSessionCount: input.activeSessionCount,
    courseCount: row.courseCount,
    completedCount: row.completedCount,
    isSelf: input.isSelf,
    capabilities: {
      changeRole: input.capabilities.changeRole,
      suspend: input.capabilities.suspend,
      reactivate: input.capabilities.reactivate,
      revokeSessions: input.capabilities.revokeSessions,
      locked: input.capabilities.locked,
    },
    history: toUserHistoryDTO(input.history),
  };
}
