// Integration tests for research consent (card S6-05) over PGlite — the
// harness of profile.integration.test.ts: committed Drizzle migrations on a
// fresh in-memory database, then the REAL route handler + service + query.
//
// Covers the card's integration list for the PUT side:
// - PUT writes BOTH columns (choice + database clock) and re-writes them;
// - a body with any other key → 400, and no row changes;
// - no session → 401 (requireApiRole runs before the body is read);
// - the DB CHECK rejects one column filled without the other;
// - getMyResearchConsent: never asked → null pair; soft-deleted → 404.
// The sign-up side (true/false/duplicate/Google → null) lives in
// src/modules/auth/better-auth.integration.test.ts.
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { users } from "@/db/schema";
import { NotFoundError, UnauthorizedError } from "@/lib/errors";

const dbHolder = vi.hoisted(() => ({ current: undefined as unknown }));
// The test's stand-in for the session cookie: the user id the route's
// guard resolves to, or null for an anonymous caller.
const sessionHolder = vi.hoisted(() => ({
  current: null as { id: string; role: "MEMBER" } | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({
  db: new Proxy(
    {},
    {
      get(_target, prop) {
        const target = dbHolder.current as
          | Record<string | symbol, unknown>
          | undefined;
        if (!target) {
          throw new Error("@/db mock used before the PGlite instance was installed");
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === "function"
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    },
  ),
}));
vi.mock("@/lib/rbac", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/rbac")>();
  return {
    ...original,
    requireApiRole: async () => {
      if (!sessionHolder.current) throw new UnauthorizedError();
      return sessionHolder.current;
    },
  };
});

import { PUT } from "@/app/api/user/research-consent/route";

import { getMyResearchConsent } from "./service";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let pglite: PGlite;
let db: Db;

const MEMBER_A = { id: "u-consent-a", role: "MEMBER" as const };
const MEMBER_B = { id: "u-consent-b", role: "MEMBER" as const };
const MEMBER_DELETED = { id: "u-consent-del", role: "MEMBER" as const };

async function consentRow(userId: string) {
  const rows = await db
    .select({
      researchConsent: users.researchConsent,
      researchConsentAt: users.researchConsentAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return rows[0];
}

function put(body: unknown): Promise<Response> {
  return PUT(
    new Request("http://localhost/api/user/research-consent", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

beforeAll(async () => {
  pglite = new PGlite();
  const pgliteDb = drizzle(pglite, { schema });
  await migrate(pgliteDb, {
    migrationsFolder: fileURLToPath(
      new URL("../../db/migrations", import.meta.url),
    ),
  });
  db = pgliteDb as unknown as Db;
  dbHolder.current = pgliteDb;

  await db.insert(users).values([
    {
      id: MEMBER_A.id,
      name: "Akun Contoh A",
      email: "consent-a@example.com",
      emailVerified: true,
    },
    {
      id: MEMBER_B.id,
      name: "Akun Contoh B",
      email: "consent-b@example.com",
      emailVerified: true,
    },
    {
      id: MEMBER_DELETED.id,
      name: "Akun Dihapus",
      email: "consent-del@example.com",
      emailVerified: true,
      deletedAt: new Date(),
    },
  ]);
});

afterAll(async () => {
  await pglite.close();
});

describe("getMyResearchConsent (card S6-05)", () => {
  it("a never-asked account reads as the null pair", async () => {
    await expect(getMyResearchConsent(MEMBER_A)).resolves.toEqual({
      granted: null,
      changedAt: null,
    });
  });

  it("soft-deleted user → NotFoundError", async () => {
    await expect(getMyResearchConsent(MEMBER_DELETED)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe("PUT /api/user/research-consent (card S6-05)", () => {
  it("no session → 401, and no row changes", async () => {
    sessionHolder.current = null;
    const response = await put({ granted: true });
    expect(response.status).toBe(401);
    expect(await consentRow(MEMBER_A.id)).toEqual({
      researchConsent: null,
      researchConsentAt: null,
    });
  });

  it("writes BOTH columns — the choice and the server time — for the session user only", async () => {
    sessionHolder.current = MEMBER_A;
    const before = Date.now();
    const response = await put({ granted: true });
    expect(response.status).toBe(200);

    const row = await consentRow(MEMBER_A.id);
    expect(row?.researchConsent).toBe(true);
    expect(row?.researchConsentAt).toBeInstanceOf(Date);
    // Database clock, not a client value: within the test's window.
    expect(row!.researchConsentAt!.getTime()).toBeGreaterThanOrEqual(before - 5_000);
    expect(row!.researchConsentAt!.getTime()).toBeLessThanOrEqual(Date.now() + 5_000);

    const json = (await response.json()) as {
      data: { granted: boolean; changedAt: string };
    };
    expect(json.data).toEqual({
      granted: true,
      changedAt: row!.researchConsentAt!.toISOString(),
    });

    // B is untouched.
    expect(await consentRow(MEMBER_B.id)).toEqual({
      researchConsent: null,
      researchConsentAt: null,
    });
  });

  it("re-writing to false refreshes the time as well", async () => {
    sessionHolder.current = MEMBER_A;
    const first = (await consentRow(MEMBER_A.id))!.researchConsentAt!;
    await new Promise((resolve) => setTimeout(resolve, 20));

    const response = await put({ granted: false });
    expect(response.status).toBe(200);
    const row = await consentRow(MEMBER_A.id);
    expect(row?.researchConsent).toBe(false);
    expect(row!.researchConsentAt!.getTime()).toBeGreaterThan(first.getTime());
  });

  it.each([
    [{ granted: true, consentAt: "2020-01-01T00:00:00Z" }],
    [{ granted: true, userId: MEMBER_B.id }],
    [{ granted: "true" }],
    [{}],
  ])("rejects %j with 400 and changes no row", async (body) => {
    sessionHolder.current = MEMBER_B;
    const response = await put(body);
    expect(response.status).toBe(400);
    expect(await consentRow(MEMBER_B.id)).toEqual({
      researchConsent: null,
      researchConsentAt: null,
    });
  });

  it("soft-deleted session user → 404", async () => {
    sessionHolder.current = MEMBER_DELETED;
    const response = await put({ granted: true });
    expect(response.status).toBe(404);
  });
});

/** Drizzle wraps the driver error; the constraint name sits on `cause`. */
async function violatedConstraint(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error) {
    const cause = (error as { cause?: { constraint?: string; message?: string } })
      .cause;
    return cause?.constraint ?? cause?.message ?? String(error);
  }
  return "no error";
}

describe("users_research_consent_pair_check (migration 0005)", () => {
  it("rejects a choice without its time", async () => {
    expect(
      await violatedConstraint(
        db.execute(
          sql`update users set research_consent = true, research_consent_at = null where id = ${MEMBER_B.id}`,
        ),
      ),
    ).toMatch(/users_research_consent_pair_check/);
  });

  it("rejects a time without its choice", async () => {
    expect(
      await violatedConstraint(
        db.execute(
          sql`update users set research_consent = null, research_consent_at = now() where id = ${MEMBER_B.id}`,
        ),
      ),
    ).toMatch(/users_research_consent_pair_check/);
  });
});
