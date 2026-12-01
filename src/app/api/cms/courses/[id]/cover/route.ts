// /api/cms/courses/{id}/cover (card S1-06 §3–4) — the builder's SAMPUL
// block. PUT { mediaId, altText } sets it, DELETE clears it; DRAFT only
// (409 otherwise). Same pattern as the other course routes: role guard
// BEFORE the body, non-UUID id → 404, domain 4xx not logged.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { BadRequestError, NotFoundError, isAppError, toErrorResponse } from "@/lib/errors";
import { requireApiRole } from "@/lib/rbac";
import { clearCourseCover, setCourseCover } from "@/modules/course/service";
import { UUID_PATTERN } from "@/modules/course/schema";

function isDomainError(error: unknown): boolean {
  return error instanceof ZodError || (isAppError(error) && error.status < 500);
}

function errorResponse(route: string, error: unknown) {
  if (!isDomainError(error)) console.error(`[${route}]`, error);
  const { status, body } = toErrorResponse(error);
  return NextResponse.json(body, { status });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireApiRole("EDITOR", request);
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) throw new NotFoundError("Kursus tidak ditemukan");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new BadRequestError("Body permintaan harus JSON valid");
    }
    const course = await setCourseCover(actor, id, body);
    return NextResponse.json({ data: course });
  } catch (error) {
    return errorResponse("PUT /api/cms/courses/:id/cover", error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireApiRole("EDITOR", request);
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) throw new NotFoundError("Kursus tidak ditemukan");

    const course = await clearCourseCover(actor, id);
    return NextResponse.json({ data: course });
  } catch (error) {
    return errorResponse("DELETE /api/cms/courses/:id/cover", error);
  }
}
