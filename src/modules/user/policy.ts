// Who may do what inside the user domain (PRD §12.1).
//
// Two failure kinds, two HTTP statuses (see src/lib/errors.ts):
// - Ownership: resource missing or not the actor's → NotFoundError (404), so
//   the existence of other users' data is never confirmed (V-05).
// - Role: authenticated but lacking the required role → ForbiddenError (403).
//
// The schema import is type-only so policy tests run without any db setup.
import type { userRoleEnum } from "@/db/schema";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

export type UserRole = (typeof userRoleEnum.enumValues)[number];

/** Minimal caller identity — Better Auth (A-09) will provide this shape. */
export type Actor = {
  id: string;
  role: UserRole;
};

// MEMBER < EDITOR < ADMIN < SUPER_ADMIN
const ROLE_RANK: Record<UserRole, number> = {
  MEMBER: 1,
  EDITOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

export function hasMinRole(role: UserRole, min: UserRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[min];
}

/** Roles allowed to appear in public contexts (article author/reviewer).
 *  Consumed by queries.ts as an inArray() filter so the gate is enforced in
 *  the WHERE clause, not just in service code. */
export const PUBLIC_PROFILE_ROLES: readonly UserRole[] = [
  "EDITOR",
  "ADMIN",
  "SUPER_ADMIN",
];

export function isPublicProfileRole(role: UserRole): boolean {
  return PUBLIC_PROFILE_ROLES.includes(role);
}

/** Self only — a mismatch is reported as 404, never 403 (hide existence). */
export function assertSelf(actor: Actor, userId: string): void {
  if (actor.id !== userId) {
    throw new NotFoundError("Pengguna tidak ditemukan");
  }
}

/** Self or ADMIN+. Anyone else gets 404. */
export function assertSelfOrAdmin(actor: Actor, userId: string): void {
  if (actor.id === userId || hasMinRole(actor.role, "ADMIN")) {
    return;
  }
  throw new NotFoundError("Pengguna tidak ditemukan");
}

/** Role gate for shared/admin resources — insufficient role gets 403. */
export function assertMinRole(actor: Actor, min: UserRole): void {
  if (!hasMinRole(actor.role, min)) {
    const readable = min.replaceAll("_", " ").toLowerCase();
    throw new ForbiddenError(`Aksi ini memerlukan peran ${readable}`);
  }
}

// ------------------------------------------------ card S5-06 CMS users

/** The fields the admin-action policy reads, for actor and target alike. */
export type AdminSubject = {
  id: string;
  role: UserRole;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
};

export type AdminCapabilities = {
  changeRole: boolean;
  suspend: boolean;
  reactivate: boolean;
  revokeSessions: boolean;
  /** Why nothing is possible: own account, or a target above the actor's
   *  reach (ADMIN on ADMIN/SUPER_ADMIN, or an actor below ADMIN / not
   *  ACTIVE). null = the actor may act on this target. */
  locked: "SELF" | "RANK" | null;
};

/** Targets an ADMIN may act on (decision 2); SUPER_ADMIN reaches all. */
const ADMIN_REACHABLE_ROLES: readonly UserRole[] = ["MEMBER", "EDITOR"];

/** Self or rank lock — the self check ALWAYS comes first (owner addition
 *  7), so a self-action is 409 even for an actor who could not act on
 *  anyone. */
export function adminLock(
  actor: AdminSubject,
  target: Pick<AdminSubject, "id" | "role">,
): "SELF" | "RANK" | null {
  if (actor.id === target.id) return "SELF";
  if (actor.status !== "ACTIVE") return "RANK";
  if (actor.role === "SUPER_ADMIN") return null;
  if (actor.role === "ADMIN" && ADMIN_REACHABLE_ROLES.includes(target.role)) {
    return null;
  }
  return "RANK";
}

/**
 * The decision table of card S5-06 (decision 2) plus status — ONE pure
 * function behind both the detail DTO (which buttons render) and every
 * mutation (after the in-transaction re-read). The page is never the
 * only guard.
 * - changeRole: SUPER_ADMIN only, any target status (a suspended Admin can
 *   still be demoted — owner addition 6);
 * - suspend only an ACTIVE target, reactivate only a SUSPENDED one;
 * - revokeSessions only while the target has a live session (the button;
 *   the mutation itself accepts 0 and still audits).
 */
export function adminCapabilities(
  actor: AdminSubject,
  target: AdminSubject & { liveSessionCount: number },
): AdminCapabilities {
  const locked = adminLock(actor, target);
  const free = locked === null;
  return {
    changeRole: free && actor.role === "SUPER_ADMIN",
    suspend: free && target.status === "ACTIVE",
    reactivate: free && target.status === "SUSPENDED",
    revokeSessions: free && target.liveSessionCount > 0,
    locked,
  };
}
