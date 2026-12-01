/*
 * One media thumbnail (card S1-06 decision 13), shared by the library grid,
 * the detail panel, the delete dialog, the cover picker and the SAMPUL
 * block. Server-safe (no hooks).
 *
 * - next/image `unoptimized` + width/height from the DB, src /media/{id}:
 *   the optimizer is never used (it would follow the redirect to an
 *   ever-changing signed URL).
 * - The box has a FIXED aspect ratio from the caller and the image is
 *   object-cover (owner addition 2): EXIF orientation is not read, so the
 *   stored width/height are only a hint and may be swapped for phone
 *   photos — the layout never depends on them.
 * - No image (video/document, or no dimensions): the video-bg placeholder.
 */
import Image from "next/image";
import { Play } from "lucide-react";

import { cn } from "@/lib/utils";
import type { MediaAssetDTO } from "@/modules/media/service";

import { mediaSrc } from "./media-format";

export function MediaThumb({
  asset,
  alt = "",
  className,
  priority = false,
}: {
  asset: Pick<MediaAssetDTO, "id" | "type" | "width" | "height">;
  /** "" = decorative (the file name is read next to it). */
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const isImage =
    asset.type === "IMAGE" && asset.width !== null && asset.height !== null;
  return (
    <div
      className={cn("relative overflow-hidden bg-ink-surface", className)}
      style={{ backgroundImage: "var(--video-bg)" }}
    >
      {isImage ? (
        <Image
          src={mediaSrc(asset.id)}
          alt={alt}
          width={asset.width!}
          height={asset.height!}
          unoptimized
          priority={priority}
          className="absolute inset-0 size-full object-cover"
        />
      ) : asset.type === "VIDEO" ? (
        <Play
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 fill-surface text-surface"
        />
      ) : null}
    </div>
  );
}
