// /api/cms/media/{id} (card S1-06 §4).
//   PATCH { altText } — the asset's default alt text (owner or ADMIN+).
//   DELETE           — one unused asset (owner or ADMIN+); in use → 409
//                      with the usage list (24b "Tidak bisa dihapus").
// Role guard first, non-UUID id → 404, domain 4xx not logged.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { BadRequestError, NotFoundError, isAppError, toErrorResponse } from "@/lib/errors";
import { requireApiRole } from "@/lib/rbac";
import { MEDIA_UUID_PATTERN } from "@/modules/media/schema";
import {
  deleteAsset,
  describeErrorForLog,
  MediaInUseError,
  updateAlt,
} from "@/modules/media/service";

const NOT_FOUND = "Aset tidak ditemukan";

function isDomainError(error: unknown): boolean {
  return error instanceof ZodError || (isAppError(error) && error.status < 500);
}

function errorResponse(route: string, error: unknown) {
  if (!isDomainError(error)) {
    console.error(`[${route}] ${describeErrorForLog(error)}`);
  }
  const { status, body } = toErrorResponse(error);
  if (error instanceof MediaInUseError) {
    return NextResponse.json({ ...body, usages: error.usages }, { status });
  }
  return NextResponse.json(body, { status });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireApiRole("EDITOR", request);
    const { id } = await params;
    if (!MEDIA_UUID_PATTERN.test(id)) throw new NotFoundError(NOT_FOUND);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new BadRequestError("Body permintaan harus JSON valid");
    }
    const asset = await updateAlt(actor, id, body);
    return NextResponse.json({ data: asset });
  } catch (error) {
    return errorResponse("PATCH /api/cms/media/:id", error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireApiRole("EDITOR", request);
    const { id } = await params;
    if (!MEDIA_UUID_PATTERN.test(id)) throw new NotFoundError(NOT_FOUND);

    await deleteAsset(actor, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse("DELETE /api/cms/media/:id", error);
  }
}
