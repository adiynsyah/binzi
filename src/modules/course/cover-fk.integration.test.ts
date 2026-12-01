// Card S1-06 §1: the courses.cover_media_id foreign key, read from the REAL
// committed migration files (0003_course_cover.sql) on a fresh PGlite — not
// from the TS schema. ON DELETE RESTRICT is the DB safety net under the
// media service's usage check (decision 5 / 10).
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import * as schema from "@/db/schema";
import { courses, mediaAssets, users } from "@/db/schema";

const FK = "courses_cover_media_id_media_assets_id_fk";

let pglite: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

/** The Postgres error under drizzle's DrizzleQueryError wrapper. */
async function pgErrorOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    const cause = (error as { cause?: unknown }).cause ?? error;
    return cause as { code?: string; constraint?: string };
  }
  throw new Error("expected the statement to fail");
}

let counter = 0;
async function insertImage(): Promise<string> {
  counter += 1;
  const rows = await db
    .insert(mediaAssets)
    .values({
      type: "IMAGE",
      storageKey: `images/2026/12/00000000-0000-4000-8000-${String(counter).padStart(12, "0")}.png`,
      filename: `gambar-${counter}.png`,
      mimeType: "image/png",
      sizeBytes: 100,
      width: 10,
      height: 10,
      altText: "Teks alternatif netral",
      uploadedBy: "u-editor",
    })
    .returning({ id: mediaAssets.id });
  return rows[0]!.id;
}

async function insertCourse(coverMediaId: string | null): Promise<string> {
  counter += 1;
  const rows = await db
    .insert(courses)
    .values({
      title: `Kursus sampul ${counter}`,
      slug: `kursus-sampul-${counter}`,
      level: "BEGINNER",
      coverMediaId,
      coverAlt: coverMediaId ? "Teks alternatif netral" : null,
      createdBy: "u-editor",
      updatedBy: "u-editor",
    })
    .returning({ id: courses.id });
  return rows[0]!.id;
}

beforeAll(async () => {
  pglite = new PGlite();
  db = drizzle(pglite, { schema });
  await migrate(db, {
    migrationsFolder: fileURLToPath(
      new URL("../../db/migrations", import.meta.url),
    ),
  });
  await db.insert(users).values({
    id: "u-editor",
    name: "Editor Satu",
    email: "editor@example.com",
    emailVerified: true,
    role: "EDITOR",
  });
});

afterAll(async () => {
  await pglite.close();
});

describe("courses.cover_media_id foreign key (migration 0003)", () => {
  it("deleting a media asset used as a cover fails on the FK (RESTRICT)", async () => {
    const mediaId = await insertImage();
    await insertCourse(mediaId);

    const error = await pgErrorOf(
      db.delete(mediaAssets).where(eq(mediaAssets.id, mediaId)),
    );
    // RESTRICT (not NO ACTION) answers restrict_violation 23001 at once,
    // instead of the deferred-check foreign_key_violation 23503.
    expect(error.code).toBe("23001");
    expect(error.constraint).toBe(FK);

    const still = await db
      .select({ id: mediaAssets.id })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, mediaId));
    expect(still).toHaveLength(1);
  });

  it("setting a cover to a media id that does not exist fails on the FK", async () => {
    const courseId = await insertCourse(null);
    const error = await pgErrorOf(
      db
        .update(courses)
        .set({ coverMediaId: "11111111-1111-4111-8111-111111111111" })
        .where(eq(courses.id, courseId)),
    );
    expect(error.code).toBe("23503");
    expect(error.constraint).toBe(FK);
  });

  it("an unused media asset can still be deleted", async () => {
    const mediaId = await insertImage();
    await db.delete(mediaAssets).where(eq(mediaAssets.id, mediaId));
    const rows = await db
      .select({ id: mediaAssets.id })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, mediaId));
    expect(rows).toHaveLength(0);
  });

  it("both cover columns are nullable: existing courses stay valid", async () => {
    const courseId = await insertCourse(null);
    const rows = await db
      .select({ coverMediaId: courses.coverMediaId, coverAlt: courses.coverAlt })
      .from(courses)
      .where(eq(courses.id, courseId));
    expect(rows[0]).toEqual({ coverMediaId: null, coverAlt: null });
  });
});
