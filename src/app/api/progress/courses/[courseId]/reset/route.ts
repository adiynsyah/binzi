// POST /api/progress/courses/{courseId}/reset — "Ya, ulangi kursus" (card
// S5-07 §3, CRS-12). The enroll-route pattern: role FIRST, then the route
// param (not a UUID → the same 404 as an unknown course), then a tiny body
// budget for `{ "confirm": true }` (Zod in the service → 400 otherwise).
// Answers 200 { data: { courseId, cycle, startHref } }; 404 not enrolled /
// unknown / unpublished; 409 course not finished, an attempt running, or a
// report pending. Domain 4xx are never logged.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { NotFoundError, isAppError, toErrorResponse } from "@/lib/errors";
import { requireApiRole } from "@/lib/rbac";
import { readJsonBody } from "@/lib/request-body";
import { UUID_PATTERN } from "@/modules/course/schema";
import { resetCourse } from "@/modules/progress/service";

const MAX_RESET_BODY_BYTES = 1024;

function isDomainError(error: unknown): boolean {
  return error instanceof ZodError || (isAppError(error) && error.status < 500);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const sessionUser = await requireApiRole("MEMBER", request);
    const { courseId } = await params;
    if (!UUID_PATTERN.test(courseId)) {
      throw new NotFoundError("Kursus tidak ditemukan.");
    }
    const body = await readJsonBody(request, MAX_RESET_BODY_BYTES);
    const data = await resetCourse(sessionUser, courseId, body);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    if (!isDomainError(error)) {
      console.error("[POST /api/progress/courses/:courseId/reset]", error);
    }
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
