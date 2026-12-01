"use client";

/*
 * Where DETAIL ASET appears (card S1-06 §5). The selected asset comes from
 * the URL (?aset=, rendered by the server), so every state is shareable:
 *   ≥ 1280 (xl)   the 24a right panel;
 *   640–1279      24t: a compact bottom sheet (thumbnail, name, "DIPAKAI
 *                 DI N TEMPAT", Detail); "Detail" opens the full content
 *                 in a dialog;
 *   < 640         the full content directly, as a full-screen dialog.
 * Closing any of them drops ?aset= from the URL.
 */
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { MediaDetailDTO } from "@/modules/media/service";

import { MediaDetail } from "./media-detail";
import { MediaThumb } from "./media-thumb";

function useMediaQuery(query: string, serverValue: boolean): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export function MediaDetailHost({
  selected,
  closeHref,
}: {
  selected: MediaDetailDTO | null;
  /** The current list URL without ?aset=. */
  closeHref: string;
}) {
  const router = useRouter();
  const isPhone = !useMediaQuery("(min-width: 640px)", true);
  const isWide = useMediaQuery("(min-width: 1280px)", true);
  const [detailOpen, setDetailOpen] = useState(false);

  function close() {
    setDetailOpen(false);
    router.replace(closeHref, { scroll: false });
  }

  function deleted() {
    setDetailOpen(false);
    router.replace(closeHref, { scroll: false });
    router.refresh();
  }

  const detail = selected ? (
    <MediaDetail key={`${selected.id}:${selected.altText ?? ""}`} asset={selected} onDeleted={deleted} />
  ) : null;

  const dialogOpen = selected !== null && !isWide && (isPhone || detailOpen);

  return (
    <>
      <aside
        aria-label="Detail aset"
        className="hidden xl:block xl:border-l xl:border-border-soft xl:pl-7"
      >
        <p className="mb-4 font-mono text-[11px] font-medium tracking-[0.14em] text-text-subtle uppercase">
          Detail aset
        </p>
        {isWide && detail ? (
          detail
        ) : (
          <p className="text-sm text-text-muted">Pilih aset untuk melihat detail.</p>
        )}
      </aside>

      {selected && !isWide && !isPhone ? (
        <div
          role="region"
          aria-label="Aset terpilih"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-[22px] pt-2 pb-[max(16px,env(safe-area-inset-bottom))] shadow-menu"
        >
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-pill bg-border-strong" />
          <div className="flex items-center gap-4">
            <MediaThumb asset={selected} className="h-12 w-[72px] shrink-0 rounded-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-text">{selected.filename}</p>
              <p
                className={cn(
                  "font-mono text-[11px] font-medium tracking-[0.08em] uppercase",
                  selected.usages.length > 0 ? "text-success" : "text-pending-tint-text",
                )}
              >
                {selected.usages.length > 0
                  ? `Dipakai di ${selected.usages.length} tempat`
                  : "Tidak dipakai"}
              </p>
            </div>
            <Button variant="secondary" size="md" onClick={() => setDetailOpen(true)}>
              Detail
            </Button>
            <button
              type="button"
              onClick={close}
              aria-label="Tutup detail aset"
              className="grid min-h-11 min-w-11 place-items-center rounded-control text-text-muted hover:bg-fill hover:text-text"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

      <Dialog
        open={dialogOpen}
        onOpenChange={(next) => {
          if (!next) {
            if (isPhone) close();
            else setDetailOpen(false);
          }
        }}
      >
        {selected ? (
          <DialogContent
            title="Detail aset"
            className="h-dvh max-h-dvh rounded-none sm:h-auto sm:max-h-[90dvh] sm:rounded-dialog"
          >
            <div className="mt-4">{detail}</div>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}
