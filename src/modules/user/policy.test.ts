// Proves the 404-vs-403 split of the user policy (A-08):
// - ownership failures throw NotFoundError (404) so other users' data
//   existence is never confirmed,
// - role failures throw ForbiddenError (403).
import { describe, expect, it } from "vitest";

import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { Actor } from "./policy";
import {
  PUBLIC_PROFILE_ROLES,
  adminCapabilities,
  adminLock,
  assertMinRole,
  assertSelf,
  assertSelfOrAdmin,
  hasMinRole,
  isPublicProfileRole,
} from "./policy";

const member: Actor = { id: "usr_member", role: "MEMBER" };
const editor: Actor = { id: "usr_editor", role: "EDITOR" };
const admin: Actor = { id: "usr_admin", role: "ADMIN" };
const superAdmin: Actor = { id: "usr_super", role: "SUPER_ADMIN" };

describe("hasMinRole", () => {
  it("ranks MEMBER < EDITOR < ADMIN < SUPER_ADMIN", () => {
    expect(hasMinRole("MEMBER", "MEMBER")).toBe(true);
    expect(hasMinRole("MEMBER", "EDITOR")).toBe(false);
    expect(hasMinRole("EDITOR", "EDITOR")).toBe(true);
    expect(hasMinRole("EDITOR", "ADMIN")).toBe(false);
    expect(hasMinRole("ADMIN", "ADMIN")).toBe(true);
    expect(hasMinRole("SUPER_ADMIN", "ADMIN")).toBe(true);
  });
});

describe("assertSelf", () => {
  it("passes for the owner", () => {
    expect(() => assertSelf(member, "usr_member")).not.toThrow();
  });

  it("throws 404 (not 403) for anyone else — even admins", () => {
    const attempt = () => assertSelf(admin, "usr_member");
    expect(attempt).toThrow(NotFoundError);
    expect(attempt).toThrow(/Pengguna tidak ditemukan/);
  });
});

describe("assertSelfOrAdmin", () => {
  it("passes for the owner and for ADMIN+", () => {
    expect(() => assertSelfOrAdmin(member, "usr_member")).not.toThrow();
    expect(() => assertSelfOrAdmin(admin, "usr_member")).not.toThrow();
    expect(() => assertSelfOrAdmin(superAdmin, "usr_member")).not.toThrow();
  });

  it("throws 404 for other non-admin actors", () => {
    const attempt = () => assertSelfOrAdmin(editor, "usr_member");
    expect(attempt).toThrow(NotFoundError);
    try {
      attempt();
    } catch (error) {
      expect((error as NotFoundError).status).toBe(404);
    }
  });
});

describe("isPublicProfileRole", () => {
  it("allows EDITOR and above — the byline/reviewer audience", () => {
    expect(isPublicProfileRole("EDITOR")).toBe(true);
    expect(isPublicProfileRole("ADMIN")).toBe(true);
    expect(isPublicProfileRole("SUPER_ADMIN")).toBe(true);
    expect(PUBLIC_PROFILE_ROLES).not.toContain("MEMBER");
  });

  it("keeps MEMBER out of public contexts", () => {
    expect(isPublicProfileRole("MEMBER")).toBe(false);
  });
});

describe("assertMinRole", () => {
  it("passes when the role is sufficient", () => {
    expect(() => assertMinRole(admin, "ADMIN")).not.toThrow();
    expect(() => assertMinRole(superAdmin, "ADMIN")).not.toThrow();
  });

  it("throws 403 with the required role in the message", () => {
    const attempt = () => assertMinRole(member, "ADMIN");
    expect(attempt).toThrow(ForbiddenError);
    try {
      attempt();
    } catch (error) {
      expect((error as ForbiddenError).status).toBe(403);
      expect((error as ForbiddenError).message).toContain("admin");
    }
    expect(() => assertMinRole(editor, "ADMIN")).toThrow(ForbiddenError);
  });

  it("words each required role: EDITOR → ahli gizi, others unchanged", () => {
    expect(() => assertMinRole(member, "EDITOR")).toThrow(
      "Aksi ini memerlukan peran ahli gizi",
    );
    expect(() => assertMinRole(member, "ADMIN")).toThrow(
      "Aksi ini memerlukan peran admin",
    );
    expect(() => assertMinRole(admin, "SUPER_ADMIN")).toThrow(
      "Aksi ini memerlukan peran super admin",
    );
  });
});

// ---------------------------------------------- card S5-06 adminCapabilities
// The full decision table (decision 2 + status, owner additions 6 and 7):
// 4 actor roles × 4 target roles × 2 target statuses × self/other, each
// with live sessions, plus the 0-session and inactive-actor cases.
describe("adminCapabilities — full matrix (card S5-06)", () => {
  type Role = "MEMBER" | "EDITOR" | "ADMIN" | "SUPER_ADMIN";
  const ROLES: Role[] = ["MEMBER", "EDITOR", "ADMIN", "SUPER_ADMIN"];
  const STATUSES = ["ACTIVE", "SUSPENDED"] as const;

  // Written out, not derived from the implementation.
  function reaches(actor: Role, target: Role): boolean {
    if (actor === "SUPER_ADMIN") return true;
    if (actor === "ADMIN") return target === "MEMBER" || target === "EDITOR";
    return false;
  }

  it("covers 64 cases exactly as the card's table", () => {
    let cases = 0;
    for (const actorRole of ROLES) {
      for (const targetRole of ROLES) {
        for (const status of STATUSES) {
          for (const self of [true, false]) {
            const actorSubject = { id: "a", role: actorRole, status: "ACTIVE" as const };
            const target = {
              id: self ? "a" : "t",
              role: self ? actorRole : targetRole,
              status,
              liveSessionCount: 2,
            };
            const caps = adminCapabilities(actorSubject, target);
            const label = `${actorRole} → ${target.role} ${status} self=${self}`;
            cases += 1;
            if (self) {
              expect(caps, label).toEqual({
                changeRole: false,
                suspend: false,
                reactivate: false,
                revokeSessions: false,
                locked: "SELF",
              });
              continue;
            }
            const free = reaches(actorRole, targetRole);
            expect(caps, label).toEqual({
              changeRole: free && actorRole === "SUPER_ADMIN",
              suspend: free && status === "ACTIVE",
              reactivate: free && status === "SUSPENDED",
              revokeSessions: free,
              locked: free ? null : "RANK",
            });
          }
        }
      }
    }
    expect(cases).toBe(64);
  });

  it("SUPER_ADMIN may change the role of a SUSPENDED Admin (owner addition 6)", () => {
    const caps = adminCapabilities(
      { id: "s", role: "SUPER_ADMIN", status: "ACTIVE" },
      { id: "t", role: "ADMIN", status: "SUSPENDED", liveSessionCount: 0 },
    );
    expect(caps.changeRole).toBe(true);
    expect(caps.reactivate).toBe(true);
  });

  it("revokeSessions only while the target has a live session", () => {
    const actorSubject = { id: "s", role: "SUPER_ADMIN" as const, status: "ACTIVE" as const };
    for (const status of STATUSES) {
      expect(
        adminCapabilities(actorSubject, { id: "t", role: "MEMBER", status, liveSessionCount: 0 })
          .revokeSessions,
      ).toBe(false);
      expect(
        adminCapabilities(actorSubject, { id: "t", role: "MEMBER", status, liveSessionCount: 1 })
          .revokeSessions,
      ).toBe(true);
    }
  });

  it("an actor that is not ACTIVE reaches nobody; self still wins first", () => {
    const suspended = { id: "s", role: "SUPER_ADMIN" as const, status: "SUSPENDED" as const };
    expect(
      adminCapabilities(suspended, { id: "t", role: "MEMBER", status: "ACTIVE", liveSessionCount: 1 })
        .locked,
    ).toBe("RANK");
    expect(adminLock(suspended, { id: "s", role: "SUPER_ADMIN" })).toBe("SELF");
  });
});
