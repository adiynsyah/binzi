"use client";

/*
 * Client islands of /cms/media (card S1-06 §5): the "Urut" select (navigates;
 * the server renders the result — the URL is the contract) and the
 * "Unggah" button that opens 24c and refreshes the list afterwards.
 */
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { MEDIA_SORTS, type MediaSort } from "@/modules/media/schema";

import { mediaListHref, type MediaListState } from "./media-format";
import { MediaUploadDialog } from "./media-upload-dialog";

const SORT_LABELS: Record<MediaSort, string> = {
  terbaru: "Terbaru",
  terlama: "Terlama",
  nama: "Nama",
};

export function MediaSortSelect({ state }: { state: MediaListState }) {
  const router = useRouter();
  const id = useId();
  return (
    <div className="flex shrink-0 items-center gap-2">
      <label htmlFor={id} className="text-sm text-text-muted">
        Urut
      </label>
      <select
        id={id}
        value={state.urut}
        onChange={(event) => {
          const urut = MEDIA_SORTS.find((sort) => sort === event.target.value) ?? "terbaru";
          router.push(mediaListHref({ ...state, urut, aset: undefined }));
        }}
        className="min-h-(--height-touch-min) rounded-control border border-border-strong bg-surface px-3 text-sm font-bold text-text"
      >
        {MEDIA_SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {SORT_LABELS[sort]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function MediaUploadButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const uploaded = useRef(false);
  return (
    <>
      <Button variant="dark" size="md" onClick={() => setOpen(true)} className="shrink-0">
        Unggah
      </Button>
      <MediaUploadDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && uploaded.current) {
            uploaded.current = false;
            router.refresh();
          }
        }}
        onUploaded={() => {
          uploaded.current = true;
        }}
      />
    </>
  );
}
