// Gate policy tests (card S2-01 "Selesai jika · Tes policy") — the table,
// row by row, pure functions over outline rows.
import { describe, expect, it } from "vitest";

import {
  assertMemberRole,
  courseLessonStatus,
  firstOpenUnattempted,
  isLessonUnlocked,
  lessonScoreAverage,
  type CourseLessonStatusRow,
  type LessonGateRow,
} from "./policy";
import type { SessionUser, UserRole } from "@/lib/rbac";
import { ForbiddenError } from "@/lib/errors";

/** `quizAttempted` row: null = no lesson_progress row yet. */
function row(quizAttempted: boolean | null): LessonGateRow {
  return { quizAttempted };
}

describe("isLessonUnlocked", () => {
  it("non-sequential course: every position is open", () => {
    const outline = [row(null), row(false), row(true)];
    for (let position = 1; position <= outline.length; position += 1) {
      expect(
        isLessonUnlocked(position, outline, false),
        `position ${position}`,
      ).toBe(true);
    }
  });

  it("sequential: position 1 is open, position 2 stays locked until quiz 1 is attempted", () => {
    const locked = [row(null), row(null)];
    expect(isLessonUnlocked(1, locked, true)).toBe(true);
    expect(isLessonUnlocked(2, locked, true)).toBe(false);

    const attempted = [row(true), row(null)];
    expect(isLessonUnlocked(2, attempted, true)).toBe(true);
  });

  it("sequential: position 3 depends ONLY on the direct predecessor (§11.4 no. 7)", () => {
    // Position 1 unattempted, position 2 attempted → position 3 opens.
    // "All previous lessons" would keep it locked — the card forbids that.
    const outline = [row(false), row(true), row(null)];
    expect(isLessonUnlocked(2, outline, true)).toBe(false);
    expect(isLessonUnlocked(3, outline, true)).toBe(true);
  });
});

describe("firstOpenUnattempted", () => {
  const sequential = (attempted: number): LessonGateRow[] => {
    const rows: LessonGateRow[] = [];
    for (let index = 0; index < 3; index += 1) {
      rows.push(row(index < attempted));
    }
    return rows;
  };

  it("walks with the participant: 0/1/2/3 attempted → 1/2/3/null", () => {
    expect(firstOpenUnattempted(sequential(0), true)).toBe(1);
    expect(firstOpenUnattempted(sequential(1), true)).toBe(2);
    expect(firstOpenUnattempted(sequential(2), true)).toBe(3);
    expect(firstOpenUnattempted(sequential(3), true)).toBeNull();
  });

  it("sends a jumping participant back to the first owed step", () => {
    // Quiz 2 attempted but quiz 1 not: the first open unattempted
    // position is 1, not 3.
    expect(firstOpenUnattempted([row(false), row(true), row(null)], true)).toBe(
      1,
    );
  });

  it("non-sequential: first unattempted lesson, null when all attempted", () => {
    expect(firstOpenUnattempted([row(false), row(false)], false)).toBe(1);
    expect(firstOpenUnattempted([row(true), row(true)], false)).toBeNull();
  });
});

describe("assertMemberRole", () => {
  const member: SessionUser = { id: "u-1", role: "MEMBER", status: "ACTIVE" };

  it("lets MEMBER+ through and fails closed for an unknown rank", () => {
    expect(() => assertMemberRole(member)).not.toThrow();
    expect(() => assertMemberRole({ ...member, role: "EDITOR" })).not.toThrow();
    // MEMBER is the lowest real rank; a role outside the enum must fail
    // closed (same cast proof as the S5-01 integration test).
    expect(() =>
      assertMemberRole({
        ...member,
        role: "GHOST" as UserRole,
      }),
    ).toThrow(ForbiddenError);
  });
});

// ------------------------------------------- S5-04 courseLessonStatus (truth table)

/** A full CourseLessonStatusRow with every progress column overridable. */
function statusRow(
  overrides: Partial<CourseLessonStatusRow> = {},
): CourseLessonStatusRow {
  return {
    status: null,
    quizAttempted: null,
    videoStatus: "NONE",
    videoWatchedPercent: null,
    quizRunning: false,
    ...overrides,
  };
}

describe("courseLessonStatus", () => {
  it("row 6: untouched lesson (no progress row / NOT_STARTED) → belum-mulai", () => {
    expect(courseLessonStatus(1, statusRow(), [statusRow()], false)).toBe(
      "belum-mulai",
    );
    expect(
      courseLessonStatus(
        1,
        statusRow({ status: "NOT_STARTED" }),
        [statusRow({ status: "NOT_STARTED" })],
        false,
      ),
    ).toBe("belum-mulai");
  });

  it("row 5: opened but the READY video is under 90 % → sedang-dipelajari", () => {
    expect(
      courseLessonStatus(
        1,
        statusRow({ status: "IN_PROGRESS", videoStatus: "READY", videoWatchedPercent: "40.00" }),
        [statusRow({ status: "IN_PROGRESS", videoStatus: "READY", videoWatchedPercent: "40.00" })],
        false,
      ),
    ).toBe("sedang-dipelajari");
  });

  it("row 4: opened + eligible (≥ 90 %, or no READY video) → quiz-belum", () => {
    expect(
      courseLessonStatus(
        1,
        statusRow({ status: "IN_PROGRESS", videoStatus: "READY", videoWatchedPercent: "90.00" }),
        [statusRow({ status: "IN_PROGRESS", videoStatus: "READY", videoWatchedPercent: "90.00" })],
        false,
      ),
    ).toBe("quiz-belum");
    expect(
      courseLessonStatus(
        1,
        statusRow({ status: "IN_PROGRESS" }),
        [statusRow({ status: "IN_PROGRESS" })],
        false,
      ),
    ).toBe("quiz-belum");
  });

  it("row 3: quiz attempted without COMPLETED → sedang-dipelajari EVEN when quiz-eligible (the row-4 question is never reached)", () => {
    expect(
      courseLessonStatus(
        1,
        statusRow({
          status: "IN_PROGRESS",
          quizAttempted: true,
          videoStatus: "READY",
          videoWatchedPercent: "90.00",
        }),
        [
          statusRow({
            status: "IN_PROGRESS",
            quizAttempted: true,
            videoStatus: "READY",
            videoWatchedPercent: "90.00",
          }),
        ],
        false,
      ),
    ).toBe("sedang-dipelajari");
  });

  it("row 2: sequential gate → terkunci (even for an opened, eligible successor)", () => {
    expect(
      courseLessonStatus(
        2,
        statusRow({ status: "IN_PROGRESS", videoStatus: "READY", videoWatchedPercent: "90.00" }),
        [statusRow(), statusRow({ status: "IN_PROGRESS" })],
        true,
      ),
    ).toBe("terkunci");
  });

  it("row 1: COMPLETED beats the re-locked gate and beats everything else", () => {
    expect(
      courseLessonStatus(
        2,
        statusRow({ status: "COMPLETED", quizAttempted: true }),
        [statusRow(), statusRow({ status: "COMPLETED", quizAttempted: true })],
        true,
      ),
    ).toBe("selesai");
  });
});

// ------------------------------------- A9c-2 courseLessonStatus (quizRunning)

describe("courseLessonStatus — running attempt (A9c-2)", () => {
  const OPEN_READY_LOW = {
    status: "IN_PROGRESS" as const,
    videoStatus: "READY" as const,
    videoWatchedPercent: "40.00",
  };

  function status(
    overrides: Partial<CourseLessonStatusRow>,
    options: { sequentialLocked?: boolean } = {},
  ) {
    const target = statusRow(overrides);
    if (options.sequentialLocked) {
      // Position 2 behind an unattempted position 1.
      return courseLessonStatus(2, target, [statusRow(), target], true);
    }
    return courseLessonStatus(1, target, [target], false);
  }

  it("running + opened + eligible → quiz-berjalan (not quiz-belum)", () => {
    expect(
      status({ status: "IN_PROGRESS", quizRunning: true }),
    ).toBe("quiz-berjalan");
  });

  it("running beats the video gate: video under 90 % still → quiz-berjalan", () => {
    expect(status({ ...OPEN_READY_LOW, quizRunning: true })).toBe(
      "quiz-berjalan",
    );
  });

  it("running with no lesson_progress row (quiz-first) → quiz-berjalan", () => {
    expect(status({ quizRunning: true })).toBe("quiz-berjalan");
  });

  it("not running keeps the S5-04 answers (quiz-belum / sedang-dipelajari)", () => {
    expect(status({ status: "IN_PROGRESS" })).toBe("quiz-belum");
    expect(status(OPEN_READY_LOW)).toBe("sedang-dipelajari");
  });

  it("locked beats running (the quiz page sends a locked lesson back)", () => {
    expect(
      status({ status: "IN_PROGRESS", quizRunning: true }, {
        sequentialLocked: true,
      }),
    ).toBe("terkunci");
  });

  it("attempted (even with a running flag — impossible data) → sedang-dipelajari", () => {
    expect(
      status({ status: "IN_PROGRESS", quizAttempted: true, quizRunning: true }),
    ).toBe("sedang-dipelajari");
  });

  it("COMPLETED beats running", () => {
    expect(
      status({ status: "COMPLETED", quizAttempted: true, quizRunning: true }),
    ).toBe("selesai");
  });

  it("after an admin reset (quiz_attempted false, status IN_PROGRESS) + a NEW running attempt → quiz-berjalan", () => {
    // revertLessonQuizRow leaves quiz_attempted = false, status IN_PROGRESS.
    expect(
      status({
        status: "IN_PROGRESS",
        quizAttempted: false,
        quizRunning: true,
      }),
    ).toBe("quiz-berjalan");
    // ...and without the new attempt it is quiz-belum again.
    expect(
      status({ status: "IN_PROGRESS", quizAttempted: false }),
    ).toBe("quiz-belum");
  });
});

describe("lessonScoreAverage (card S5-07 owner correction 2)", () => {
  it("is the plain, UNROUNDED mean — rounding is the caller's job", () => {
    expect(lessonScoreAverage([50, 75])).toBe(62.5);
    expect(lessonScoreAverage([100, 0, 0])).toBeCloseTo(33.333333, 5);
    expect(lessonScoreAverage([88])).toBe(88);
  });

  it("has no average for an empty list", () => {
    expect(lessonScoreAverage([])).toBeNull();
  });
});
