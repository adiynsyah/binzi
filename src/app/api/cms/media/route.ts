// /api/cms/media (card S1-06 §4).
//   GET  ?jenis=gambar&q=… — the cover picker's image list (EDITOR+).
//   POST multipart { file, altText } — upload ONE image (decision 2).
//
// Upload order (card §4, owner answer Q3): role → storage configured →
// Content-Length (411 / 413, BEFORE formData() so an oversized body is
// never buffered) → rate-limit slot (429) → formData() → service (size,
// magic bytes, dimensions, alt, putObject, row + audit).
//
// Logging: domain 4xx are expected and not logged; everything else goes
// through describeErrorForLog — never the raw error, whose message may
// embed an R2 object key.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  BadRequestError,
  PayloadTooLargeError,
  isAppError,
  toErrorResponse,
} from "@/lib/errors";
import { requireApiRole } from "@/lib/rbac";
import {
  MEDIA_IMAGE_MAX_BYTES,
  MEDIA_UPLOAD_BODY_SLACK_BYTES,
  UPLOAD_MESSAGES,
} from "@/modules/media/schema";
import {
  assertStorageReady,
  describeErrorForLog,
  listImagesForPicker,
  reserveUploadSlot,
  uploadImage,
} from "@/modules/media/service";

function isDomainError(error: unknown): boolean {
  return error instanceof ZodError || (isAppError(error) && error.status < 500);
}

function errorResponse(route: string, error: unknown) {
  if (!isDomainError(error)) {
    console.error(`[${route}] ${describeErrorForLog(error)}`);
  }
  const { status, body } = toErrorResponse(error);
  return NextResponse.json(body, { status });
}

export async function GET(request: Request) {
  try {
    const actor = await requireApiRole("EDITOR", request);
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const items = await listImagesForPicker(actor, params);
    return NextResponse.json({ data: items });
  } catch (error) {
    return errorResponse("GET /api/cms/media", error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireApiRole("EDITOR", request);
    assertStorageReady();

    const lengthHeader = request.headers.get("content-length");
    if (lengthHeader === null || !/^\d+$/.test(lengthHeader)) {
      return NextResponse.json(
        { error: { code: "LENGTH_REQUIRED", message: "Ukuran unggahan tidak diketahui." } },
        { status: 411 },
      );
    }
    if (Number(lengthHeader) > MEDIA_IMAGE_MAX_BYTES + MEDIA_UPLOAD_BODY_SLACK_BYTES) {
      throw new PayloadTooLargeError(UPLOAD_MESSAGES.tooLarge);
    }

    await reserveUploadSlot(actor);

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new BadRequestError("Body permintaan harus multipart/form-data.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new ZodError([
        { code: "custom", path: ["file"], message: UPLOAD_MESSAGES.missingFile },
      ]);
    }

    const asset = await uploadImage(actor, {
      bytes: new Uint8Array(await file.arrayBuffer()),
      filename: file.name,
      altText: form.get("altText"),
    });
    return NextResponse.json({ data: asset }, { status: 201 });
  } catch (error) {
    return errorResponse("POST /api/cms/media", error);
  }
}
