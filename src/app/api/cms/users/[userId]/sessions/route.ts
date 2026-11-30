// DELETE /api/cms/users/{userId}/sessions — "Keluarkan dari semua
// perangkat" (card S5-06 §7). ADMIN first; no body; an id outside
// USER_ID_PATTERN → 404 before the service. Answers 200
// { data: { revoked } } — the number of LIVE sessions that ended.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { NotFoundError, isAppError, toErrorResponse } from "@/lib/errors";
import { requireApiRole } from "@/lib/rbac";
import { USER_ID_PATTERN } from "@/modules/user/schema";
import { revokeUserSessions } from "@/modules/user/service";

function isDomainError(error: unknown): boolean {
  return error instanceof ZodError || (isAppError(error) && error.status < 500);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const sessionUser = await requireApiRole("ADMIN", request);
    const { userId } = await params;
    if (!USER_ID_PATTERN.test(userId)) {
      throw new NotFoundError("Pengguna tidak ditemukan");
    }
    const result = await revokeUserSessions(sessionUser, userId);
    return NextResponse.json({ data: { revoked: result.revoked } });
  } catch (error) {
    if (!isDomainError(error)) {
      console.error("[DELETE /api/cms/users/:userId/sessions]", error);
    }
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
