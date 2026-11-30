// POST /api/cms/users/{userId}/status — deactivate / reactivate (card
// S5-06 §7, screen 25d). ADMIN first (the rank rule lives in the
// service); an id outside USER_ID_PATTERN → 404 before the service.
// Answers 200 { data: { status } }.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { NotFoundError, isAppError, toErrorResponse } from "@/lib/errors";
import { requireApiRole } from "@/lib/rbac";
import { readJsonBody } from "@/lib/request-body";
import { USER_ID_PATTERN } from "@/modules/user/schema";
import { setUserStatus } from "@/modules/user/service";

const MAX_ADMIN_BODY_BYTES = 4096;

function isDomainError(error: unknown): boolean {
  return error instanceof ZodError || (isAppError(error) && error.status < 500);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const sessionUser = await requireApiRole("ADMIN", request);
    const { userId } = await params;
    if (!USER_ID_PATTERN.test(userId)) {
      throw new NotFoundError("Pengguna tidak ditemukan");
    }
    const body = await readJsonBody(request, MAX_ADMIN_BODY_BYTES);
    const result = await setUserStatus(sessionUser, userId, body);
    return NextResponse.json({ data: { status: result.status } });
  } catch (error) {
    if (!isDomainError(error)) {
      console.error("[POST /api/cms/users/:userId/status]", error);
    }
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
