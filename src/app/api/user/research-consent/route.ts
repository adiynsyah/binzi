// PUT /api/user/research-consent — the /belajar prompt and the /profil
// "Penelitian" section (card S6-05). The body carries { granted } ONLY
// (researchConsentInput is a strictObject) and the write targets the
// SESSION user, so no user id and no timestamp ever appear on the wire —
// the time is the database clock. Route pattern mirrors /api/user/profile:
// role FIRST, domain 4xx never logged.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { isAppError, toErrorResponse } from "@/lib/errors";
import { readJsonBody } from "@/lib/request-body";
import { requireApiRole } from "@/lib/rbac";
import { setMyResearchConsent } from "@/modules/user/service";

/** `{"granted":false}` plus slack — anything bigger is not this contract. */
const MAX_CONSENT_BODY_BYTES = 256;

function isDomainError(error: unknown): boolean {
  return (
    error instanceof ZodError || (isAppError(error) && error.status < 500)
  );
}

export async function PUT(request: Request) {
  try {
    const sessionUser = await requireApiRole("MEMBER", request);
    const body = await readJsonBody(request, MAX_CONSENT_BODY_BYTES);

    const consent = await setMyResearchConsent(sessionUser, body);
    return NextResponse.json({ data: consent }, { status: 200 });
  } catch (error) {
    if (!isDomainError(error)) {
      console.error("[PUT /api/user/research-consent]", error);
    }
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
