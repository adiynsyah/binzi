// Migration 0004 (card S5-07 Kerjakan no. 1): additive only. Rows written
// by the PRE-0004 schema (the code on main) must come out as cycle 1, and
// the new constraints must hold: UNIQUE(enrollment_id, cycle) and
// CHECK (cycle >= 1) on both tables.
//
// The committed SQL files are applied by hand in journal order so a row can
// be inserted BETWEEN 0003 and 0004 — drizzle's migrator would apply all
// of them at once.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const migrationsDir = fileURLToPath(new URL("../../db/migrations/", import.meta.url));
const journal = JSON.parse(
  readFileSync(`${migrationsDir}meta/_journal.json`, "utf8"),
) as { entries: { idx: number; tag: string }[] };

async function applyMigration(pglite: PGlite, tag: string): Promise<void> {
  const text = readFileSync(`${migrationsDir}${tag}.sql`, "utf8");
  for (const statement of text.split("--> statement-breakpoint")) {
    if (statement.trim().length > 0) await pglite.exec(statement);
  }
}

let pglite: PGlite;
let enrollmentId: string;

beforeAll(async () => {
  pglite = new PGlite();
  const tags = journal.entries
    .sort((a, b) => a.idx - b.idx)
    .map((entry) => entry.tag);
  const target = tags.indexOf("0004_enrollment_cycles");
  expect(target).toBeGreaterThan(0);

  for (const tag of tags.slice(0, target)) await applyMigration(pglite, tag);

  // A pre-0004 world: one participant, one course, one quiz, one finished
  // attempt — inserted WITHOUT a cycle column (it does not exist yet).
  await pglite.exec(`
    insert into users (id, name, email) values ('u-old', 'Peserta Lama', 'lama@example.com');
    insert into courses (id, title, slug, level, created_by, updated_by)
      values ('00000000-0000-4000-8000-000000000001', 'Kursus Dummy', 'kursus-dummy', 'BEGINNER', 'u-old', 'u-old');
    insert into quizzes (id, type, title, duration_minutes)
      values ('00000000-0000-4000-8000-000000000002', 'LESSON', 'Quiz Dummy', 10);
    insert into enrollments (id, user_id, course_id)
      values ('00000000-0000-4000-8000-000000000003', 'u-old', '00000000-0000-4000-8000-000000000001');
    insert into quiz_attempts (quiz_id, user_id, enrollment_id, attempt_number, status, question_order, started_at, expires_at)
      values ('00000000-0000-4000-8000-000000000002', 'u-old', '00000000-0000-4000-8000-000000000003', 1, 'SUBMITTED', '{}', now(), now());
  `);
  enrollmentId = "00000000-0000-4000-8000-000000000003";

  for (const tag of tags.slice(target)) await applyMigration(pglite, tag);
});

afterAll(async () => {
  await pglite.close();
});

describe("migration 0004 (enrollment cycles)", () => {
  it("gives every pre-existing attempt cycle 1", async () => {
    const rows = await pglite.query<{ cycle: number }>(
      "select cycle from quiz_attempts",
    );
    expect(rows.rows).toEqual([{ cycle: 1 }]);
  });

  it("starts with no snapshots", async () => {
    const rows = await pglite.query<{ count: number }>(
      "select count(*)::int as count from enrollment_cycles",
    );
    expect(rows.rows[0]?.count).toBe(0);
  });

  it("rejects a second snapshot of the same (enrollment, cycle)", async () => {
    await pglite.query(
      "insert into enrollment_cycles (enrollment_id, cycle, status) values ($1, 1, 'PASSED')",
      [enrollmentId],
    );
    await expect(
      pglite.query(
        "insert into enrollment_cycles (enrollment_id, cycle, status) values ($1, 1, 'COMPLETED')",
        [enrollmentId],
      ),
    ).rejects.toThrow(/enrollment_cycles_enrollment_cycle_unique/);
  });

  it("rejects cycle < 1 on both tables", async () => {
    await expect(
      pglite.query(
        "insert into enrollment_cycles (enrollment_id, cycle, status) values ($1, 0, 'PASSED')",
        [enrollmentId],
      ),
    ).rejects.toThrow(/enrollment_cycles_cycle_check/);
    await expect(
      pglite.query("update quiz_attempts set cycle = 0"),
    ).rejects.toThrow(/quiz_attempts_cycle_check/);
  });

  it("keeps a snapshotted enrollment from being deleted (on delete restrict)", async () => {
    // Drop the attempt first so ONLY the snapshot's FK can block the delete.
    await pglite.query("delete from quiz_attempts");
    await expect(
      pglite.query("delete from enrollments where id = $1", [enrollmentId]),
    ).rejects.toThrow(/enrollment_cycles_enrollment_id_enrollments_id_fk/);
  });
});
