// Media-specific domain errors (card S1-06). Module-internal; service.ts
// re-exports what routes need.
import { ZodError } from "zod";

import { AppError, ConflictError } from "@/lib/errors";

import type { MediaUsageDTO } from "./serializer";

/** 24b "Tidak bisa dihapus": 409 carrying the places that still use it. */
export class MediaInUseError extends ConflictError {
  readonly usages: MediaUsageDTO[];

  constructor(usages: MediaUsageDTO[]) {
    super(
      `Gambar ini masih dipakai di ${usages.length} tempat. Lepaskan dulu dari tempat-tempat ini.`,
    );
    this.usages = usages;
  }
}

/** PRD §12.4 upload limit (owner answer Q3): 429. */
export class UploadRateLimitedError extends AppError {
  constructor(message: string) {
    super(429, "RATE_LIMITED", message);
  }
}

/** A 400 on one upload field, same shape as a schema failure. */
export function mediaFieldError(
  path: "file" | "altText",
  message: string,
): ZodError {
  return new ZodError([{ code: "custom", path: [path], message }]);
}
