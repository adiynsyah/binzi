/*
 * Publish checklist (card S1-02 §5, CMS-06): a PURE evaluator — no DB, no
 * "server-only" — so it is unit-testable directly and reusable as the S1-08
 * server gate ("Kirim & terbitkan"). The builder passes it row summaries;
 * the labels below are the exact UI copy (card §5, "label persis seperti
 * ini").
 */

/**
 * Cover requirement (decision 3 Nov: hidden until covers existed). Card
 * S1-06 decision 7 turns it ON: item 5 "Sampul + teks alternatif" is
 * listed and the total is 7 (21g "m / 7"). Older DRAFT/IN_REVIEW courses
 * without a cover can no longer be sent or published until one is set —
 * intended. `options.coverRequired` still overrides it for tests.
 */
export const COVER_REQUIREMENT_ENABLED = true;

/** Shortage line for item 5 (agent proposal, card S1-06 — in the PR). */
export const COVER_MISSING_LINE = "Sampul + teks alternatif belum dipasang";

/**
 * Item 5 is met when a cover asset is set AND its per-use alt text is not
 * blank after trimming (card S1-06 decision 7). The ONE definition — the
 * builder and the submit/publish gate both reach it through
 * publishChecklistInputFrom.
 */
export function hasCourseCover(cover: {
  coverMediaId: string | null;
  coverAlt: string | null;
}): boolean {
  return cover.coverMediaId !== null && (cover.coverAlt ?? "").trim() !== "";
}

export type ChecklistLessonInput = {
  orderIndex: number;
  isContentEmpty: boolean;
  quizQuestionCount: number;
};

export type PublishChecklistInput = {
  title: string;
  level: string;
  summary: string | null;
  slug: string;
  isDescriptionEmpty: boolean;
  /** Item 5 (card S1-06): hasCourseCover of the course row. */
  hasCover?: boolean;
  lessons: ChecklistLessonInput[];
  finalQuizQuestionCount: number;
  /** From system_settings quiz.min_questions (quiz module, fail-closed). */
  minQuestions: number;
};

export type PublishChecklistItem = {
  key: string;
  label: string;
  met: boolean;
};

/**
 * Row facts both checklist callers can provide (card S1-08 §1, owner
 * review addition 2): getCourseBuilder fills it from its unlocked read,
 * the submit/publish gate from the locked courses row plus fresh post-lock
 * statements. The lesson entries arrive ALREADY shaped by the lesson
 * module's one outline statement — nobody rebuilds isContentEmpty or
 * counts a second way.
 */
export type PublishChecklistSource = {
  title: string;
  level: string;
  summary: string | null;
  slug: string;
  isDescriptionEmpty: boolean;
  /** The courses row's cover columns (card S1-06). */
  coverMediaId: string | null;
  coverAlt: string | null;
  lessons: ChecklistLessonInput[];
  finalQuizQuestionCount: number;
};

/**
 * The ONE builder of evaluatePublishChecklist inputs: the builder page and
 * the server gate funnel through this function, so their inputs can never
 * diverge in shape or content origin.
 */
export function publishChecklistInputFrom(
  source: PublishChecklistSource,
  minQuestions: number,
): PublishChecklistInput {
  return {
    title: source.title,
    level: source.level,
    summary: source.summary,
    slug: source.slug,
    isDescriptionEmpty: source.isDescriptionEmpty,
    hasCover: hasCourseCover(source),
    lessons: source.lessons,
    finalQuizQuestionCount: source.finalQuizQuestionCount,
    minQuestions,
  };
}

export type PublishChecklist = {
  items: PublishChecklistItem[];
  /** How many items are met ("m" of the "m / 6" header). */
  met: number;
  total: number;
  /** Human-readable shortage lines (the "n hal perlu dilengkapi" block). */
  missing: string[];
};

export type EvaluateChecklistOptions = {
  /** Test-only override of COVER_REQUIREMENT_ENABLED. */
  coverRequired?: boolean;
};

export function evaluatePublishChecklist(
  input: PublishChecklistInput,
  options: EvaluateChecklistOptions = {},
): PublishChecklist {
  const coverRequired = options.coverRequired ?? COVER_REQUIREMENT_ENABLED;

  // Item 3 is satisfied by a filled slug: uniqueness is GUARANTEED by the
  // courses_slug_unique constraint (S1-01) — a saved course can never hold
  // a duplicate slug, so re-checking the table here would prove nothing.
  const items: PublishChecklistItem[] = [
    { key: "title-level", label: "Judul & level", met: input.title.trim().length > 0 && input.level.trim().length > 0 },
    { key: "summary", label: "Ringkasan", met: input.summary !== null && input.summary.trim().length > 0 },
    { key: "slug", label: "Slug unik", met: input.slug.trim().length > 0 },
    { key: "description", label: "Deskripsi lengkap", met: !input.isDescriptionEmpty },
  ];

  if (coverRequired) {
    items.push({ key: "cover", label: "Sampul + teks alternatif", met: input.hasCover === true });
  }

  // CRS-08 makes EVERY lesson load-bearing: with sequential material, one
  // quiz without questions locks the next lesson forever — hence `every`,
  // not `some` (decision 4 Nov).
  const lessonsComplete =
    input.lessons.length >= 1 &&
    input.lessons.every(
      (lesson) =>
        !lesson.isContentEmpty &&
        lesson.quizQuestionCount >= input.minQuestions,
    );
  items.push({
    key: "lessons",
    label: "Semua materi lengkap (teks + quiz)",
    met: lessonsComplete,
  });

  items.push({
    key: "final-quiz",
    label: `Final Quiz ≥ ${input.minQuestions} soal`,
    met: input.finalQuizQuestionCount >= input.minQuestions,
  });

  // Deliberate deviation from 21a: video shortages are NOT listed here —
  // video is optional (CRS-03) and only shows as the row marker in the
  // outline. Noted in the PR.
  const missing: string[] = [];
  if (input.isDescriptionEmpty) {
    missing.push("Deskripsi kursus belum diisi");
  }
  // A shortage line is REQUIRED for every unmet item: the submit/publish
  // dialogs lock on `missing.length`, not on met < total.
  if (coverRequired && input.hasCover !== true) {
    missing.push(COVER_MISSING_LINE);
  }
  if (input.lessons.length === 0) {
    missing.push("Belum ada materi");
  } else {
    for (const lesson of input.lessons) {
      if (lesson.isContentEmpty) {
        missing.push(`Materi ${lesson.orderIndex} belum punya teks isi`);
      }
      if (lesson.quizQuestionCount === 0) {
        missing.push(`Materi ${lesson.orderIndex} belum punya quiz`);
      } else if (lesson.quizQuestionCount < input.minQuestions) {
        missing.push(
          `Quiz materi ${lesson.orderIndex} baru ${lesson.quizQuestionCount} dari ${input.minQuestions} soal`,
        );
      }
    }
  }
  if (input.finalQuizQuestionCount < input.minQuestions) {
    missing.push(
      `Final Quiz baru ${input.finalQuizQuestionCount} dari ${input.minQuestions} soal`,
    );
  }

  return {
    items,
    met: items.filter((item) => item.met).length,
    total: items.length,
    missing,
  };
}
