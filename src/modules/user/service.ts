// The ONLY public door of the user module (A-08). Routes, server actions,
// and other modules import functions — and DTO types via `import type` —
// from here; never queries.ts (ESLint-enforced), serializer.ts, or policy.ts.
//
// Canonical guard order (see src/modules/README.md):
// - Role-gated endpoints (e.g. listUsersForCms): check the role FIRST, then
//   parse input — unauthorized callers must not learn the input contract.
// - Ownership-based endpoints: parse input first (the target id is needed),
//   then the ownership policy, then the query.
// Raw rows never cross this boundary; every return value is a JSON-safe DTO.
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { CMS_TABLE_PAGE_SIZE, pageWindow } from "@/lib/pagination";
import { roleAtLeast, type SessionUser } from "@/lib/rbac";

import type { Actor } from "./policy";
import { adminCapabilities, assertSelf, assertSelfOrAdmin } from "./policy";
import * as userQueries from "./queries";
import {
  getUserInput,
  listUsersQuery,
  updateNameInput,
  updateProfileInput,
  userIdInput,
} from "./schema";
import type {
  AccountSecurityDTO,
  PublicUserDTO,
  UserCapabilitiesDTO,
  UserDetailDTO,
  UserHistoryEntryDTO,
  UserListItemDTO,
  UserListPageDTO,
  UserPrivateDTO,
} from "./serializer";
import {
  toAccountSecurityDTO,
  toPublicUserDTO,
  toUserDetailDTO,
  toUserListItemDTO,
  toUserPrivateDTO,
} from "./serializer";

// DTO types for consumers: import these from service, not from serializer.
export type {
  AccountSecurityDTO,
  PublicUserDTO,
  UserCapabilitiesDTO,
  UserDetailDTO,
  UserHistoryEntryDTO,
  UserListItemDTO,
  UserListPageDTO,
  UserPrivateDTO,
};

/** Owner's own profile, or any profile for ADMIN+. Everyone else gets 404. */
export async function getUserProfile(
  actor: Actor,
  input: unknown,
): Promise<UserPrivateDTO> {
  const { userId } = getUserInput.parse(input);
  assertSelfOrAdmin(actor, userId);

  const row = await userQueries.findUserById(userId);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toUserPrivateDTO(row);
}

/** Owner-only profile edit (name/phone). Admin editing others is out of
 *  scope here and belongs to a future admin-management card. */
export async function updateUserProfile(
  actor: Actor,
  input: unknown,
): Promise<UserPrivateDTO> {
  const parsed = updateProfileInput.parse(input);
  assertSelf(actor, parsed.userId);

  const row = await userQueries.updateUserProfile(parsed.userId, {
    name: parsed.name,
    phone: parsed.phone,
  });
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toUserPrivateDTO(row);
}

/** The /profil name form (card S5-05): parses { name } ONLY — there is no
 *  userId in the payload, the write always targets the session user — and
 *  reuses the same notDeleted-guarded query as updateUserProfile, so an
 *  omitted phone is left untouched. Missing/soft-deleted user → 404. */
export async function updateMyName(
  actor: Actor,
  input: unknown,
): Promise<UserPrivateDTO> {
  const { name } = updateNameInput.parse(input);

  const row = await userQueries.updateUserProfile(actor.id, { name });
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toUserPrivateDTO(row);
}

/** The /profil Keamanan summary (card S5-05): password set?, Google
 *  linked?, how many sessions are alive right now (this device included).
 *  Owner-only by construction — the actor IS the subject. */
export async function getAccountSecurity(
  actor: Actor,
): Promise<AccountSecurityDTO> {
  const row = await userQueries.findAccountSecurity(actor.id);
  return toAccountSecurityDTO(row);
}

/** Public byline/reviewer data — no actor required. The EDITOR+ role gate
 *  lives in the query's WHERE clause (PUBLIC_PROFILE_ROLES), so non-public
 *  users are simply not found (404). Other modules (e.g. article) consume
 *  this via service.ts. */
export async function getPublicUserProfile(
  input: unknown,
): Promise<PublicUserDTO> {
  const { userId } = getUserInput.parse(input);

  const row = await userQueries.findPublicUserById(userId);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toPublicUserDTO(row);
}

// ------------------------------------------------ card S5-06 CMS users

/** ADMIN+ or 403 — always BEFORE any input is parsed. */
function assertAdminActor(actor: SessionUser): void {
  if (!roleAtLeast(actor.role, "ADMIN")) {
    throw new ForbiddenError("Aksi ini memerlukan peran admin");
  }
}

/**
 * /cms/pengguna (25a): tab counts, the filtered + searched total, and one
 * page of rows. The URL is the contract: every unknown value falls back
 * to its default; a page past the end shows the last page.
 */
export async function listUsersForCms(
  actor: SessionUser,
  rawQuery: unknown,
): Promise<UserListPageDTO> {
  assertAdminActor(actor);
  const query = listUsersQuery.parse(rawQuery ?? {});

  const [counts, total] = await Promise.all([
    userQueries.selectUserListCounts(),
    userQueries.selectUserListTotal(query.saring, query.q),
  ]);
  const { page, totalPages, offset } = pageWindow(
    total,
    query.halaman,
    CMS_TABLE_PAGE_SIZE,
  );
  const rows = await userQueries.selectUserListItems({
    filter: query.saring,
    q: query.q,
    sort: query.urut,
    limit: CMS_TABLE_PAGE_SIZE,
    offset,
  });
  return {
    counts: { ...counts },
    total,
    page,
    pageSize: CMS_TABLE_PAGE_SIZE,
    totalPages,
    items: rows.map(toUserListItemDTO),
  };
}

/**
 * /cms/pengguna/[id] (25b): the head, the account box, the capabilities
 * the buttons follow, and "Riwayat admin". Missing or soft-deleted →
 * NotFoundError. Progress & grades come from the attempt service.
 */
export async function getUserForCms(
  actor: SessionUser,
  input: unknown,
): Promise<UserDetailDTO> {
  assertAdminActor(actor);
  const { userId } = userIdInput.parse(input);

  const row = await userQueries.selectUserDetailRow(userId);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");

  const [security, history] = await Promise.all([
    userQueries.findAccountSecurity(userId),
    userQueries.selectUserHistory(userId),
  ]);
  const capabilities = adminCapabilities(
    { id: actor.id, role: actor.role, status: actor.status },
    {
      id: row.id,
      role: row.role,
      status: row.status,
      liveSessionCount: security.activeSessionCount,
    },
  );
  return toUserDetailDTO({
    row,
    activeSessionCount: security.activeSessionCount,
    isSelf: row.id === actor.id,
    capabilities,
    history,
  });
}
