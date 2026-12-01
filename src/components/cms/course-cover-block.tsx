"use client";

/*
 * SAMPUL block of the builder settings panel (21g; card S1-06 §5).
 *   DRAFT, no cover → dashed box "+ Pilih dari media";
 *   DRAFT, cover    → thumbnail + its alt text + "Ganti" / "Lepas";
 *   not DRAFT       → read-only (thumbnail + alt, or "Belum ada sampul").
 * Every change goes through PUT/DELETE /api/cms/courses/{id}/cover, then a
 * router.refresh() so the checklist (item 5) and DTO re-render from the
 * server. Buttons are type="button": the block sits inside the settings
 * <form>.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { CmsCourseBuilderDTO } from "@/modules/course/service";

import { CoverPickerDialog } from "./cover-picker-dialog";
import { MediaThumb } from "./media-thumb";

type ErrorBody = { error?: { message?: string; fields?: { message: string }[] } };

async function errorMessageOf(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as ErrorBody | null;
  return body?.error?.fields?.[0]?.message ?? body?.error?.message ?? "Sampul gagal disimpan. Coba lagi.";
}

export function CourseCoverBlock({
  course,
  editable,
}: {
  course: Pick<CmsCourseBuilderDTO, "id" | "cover">;
  editable: boolean;
}) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cover = course.cover;

  // Focus after a change (review PR 164): the control that triggered it
  // leaves the DOM once router.refresh() re-renders the block, so focus
  // would fall to the top of the page. "Pasang sampul" → "Ganti";
  // "Lepas" → "+ Pilih dari media". Applied only once the refreshed
  // props show the new state.
  const [focusAfter, setFocusAfter] = useState<"ganti" | "pilih" | null>(null);
  const gantiRef = useRef<HTMLButtonElement>(null);
  const pilihRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusAfter === "ganti" && cover !== null && gantiRef.current) {
      gantiRef.current.focus();
      setFocusAfter(null);
    } else if (focusAfter === "pilih" && cover === null && pilihRef.current) {
      pilihRef.current.focus();
      setFocusAfter(null);
    }
  }, [focusAfter, cover]);

  async function setCover(choice: { mediaId: string; altText: string }): Promise<string | null> {
    try {
      const response = await fetch(`/api/cms/courses/${course.id}/cover`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(choice),
      });
      if (!response.ok) return errorMessageOf(response);
      setError(null);
      setFocusAfter("ganti");
      router.refresh();
      return null;
    } catch {
      return "Sampul gagal disimpan. Periksa koneksi, lalu coba lagi.";
    }
  }

  async function clearCover() {
    setClearing(true);
    setError(null);
    try {
      const response = await fetch(`/api/cms/courses/${course.id}/cover`, { method: "DELETE" });
      if (response.ok) {
        setFocusAfter("pilih");
        router.refresh();
      } else {
        setError(await errorMessageOf(response));
      }
    } catch {
      setError("Sampul gagal dilepas. Periksa koneksi, lalu coba lagi.");
    }
    setClearing(false);
  }

  const thumb = cover ? (
    <MediaThumb
      asset={{ id: cover.id, type: "IMAGE", width: cover.width, height: cover.height }}
      alt={cover.alt}
      className="aspect-[16/9] w-full rounded-control"
    />
  ) : null;

  return (
    <section aria-labelledby="builder-cover-heading" className="border-t border-border-soft pt-5">
      <h3
        id="builder-cover-heading"
        className="font-mono text-xs tracking-wide text-text-subtle uppercase"
      >
        Sampul
      </h3>

      {!editable ? (
        cover ? (
          <div className="mt-3">
            {thumb}
            <p className="mt-2 text-sm text-text-muted">{cover.alt}</p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-text-muted">Belum ada sampul</p>
        )
      ) : cover ? (
        <div className="mt-3">
          {thumb}
          <p className="mt-2 text-sm text-text-muted">
            <span className="sr-only">Teks alternatif: </span>
            {cover.alt}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              ref={gantiRef}
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setPickerOpen(true)}
            >
              Ganti
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={clearCover}
              loading={clearing}
              loadingLabel="Melepas…"
            >
              Lepas
            </Button>
          </div>
        </div>
      ) : (
        <button
          ref={pilihRef}
          type="button"
          onClick={() => setPickerOpen(true)}
          className="mt-3 grid min-h-[110px] w-full place-items-center rounded-card border border-dashed border-border-dashed bg-surface-2 text-sm font-bold text-text hover:bg-fill"
        >
          + Pilih dari media
        </button>
      )}

      {error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : null}

      {editable ? (
        <CoverPickerDialog
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          initial={cover ? { id: cover.id, alt: cover.alt } : null}
          onConfirm={setCover}
        />
      ) : null}
    </section>
  );
}
