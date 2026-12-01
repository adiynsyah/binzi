"use client";

/*
 * "Pilih sampul" — the cover picker in the 24d style (card S1-06 §5).
 * Search, a grid of IMAGES only (the 48 newest, owner addition 4; search
 * reaches the rest), ONE selection, the Teks alternatif field prefilled
 * from the asset's default alt and editable per use (1–125, required),
 * "Pasang sampul". "Unggah baru" opens 24c and selects what it uploads.
 *
 * Built to be reused by S1-07b ("Sisipkan gambar"): the list/selection/alt
 * part does not know about courses — only `onConfirm` does.
 */
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ALT_TEXT_MAX, altTextField } from "@/modules/media/schema";
import type { MediaAssetDTO } from "@/modules/media/service";

import { mediaMetaLine, usageBadgeText } from "./media-format";
import { MediaThumb } from "./media-thumb";
import { MediaUploadDialog } from "./media-upload-dialog";

export function CoverPickerDialog({
  open,
  onOpenChange,
  initial,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The current cover (preselected), if any. */
  initial: { id: string; alt: string } | null;
  /** Persists the choice; resolves to an error message or null. */
  onConfirm: (choice: { mediaId: string; altText: string }) => Promise<string | null>;
}) {
  const searchId = useId();
  const altId = useId();
  const altHintId = useId();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MediaAssetDTO[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MediaAssetDTO | null>(null);
  const [alt, setAlt] = useState("");
  const [altError, setAltError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  // After a successful confirm the caller moves focus itself (the trigger
  // that opened the picker may be about to leave the DOM), so the dialog
  // must not restore focus on close (review PR 164).
  const confirmedRef = useRef(false);

  // Load (and re-load on search) while open; a short debounce on typing.
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ jenis: "gambar" });
        if (query.trim() !== "") params.set("q", query.trim());
        const response = await fetch(`/api/cms/media?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { data: MediaAssetDTO[] };
        setItems(body.data);
        setLoadError(null);
        if (initial && !selected) {
          const current = body.data.find((item) => item.id === initial.id);
          if (current) {
            setSelected(current);
            setAlt(initial.alt);
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Daftar gambar gagal dimuat. Coba lagi.");
        }
      }
    }, query === "" ? 0 : 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
    // `selected`/`initial` only seed the first load; not re-fetch triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query]);

  function choose(asset: MediaAssetDTO) {
    setSelected(asset);
    // The per-use alt starts from the asset's default (24a/24d note).
    setAlt(asset.id === initial?.id ? initial.alt : (asset.altText ?? ""));
    setAltError(null);
    setSubmitError(null);
  }

  function handleOpenChange(next: boolean) {
    if (saving) return;
    if (!next) {
      setQuery("");
      setItems(null);
      setSelected(null);
      setAlt("");
      setAltError(null);
      setSubmitError(null);
    }
    onOpenChange(next);
  }

  async function confirm() {
    if (!selected) return;
    const parsed = altTextField.safeParse(alt);
    if (!parsed.success) {
      setAltError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setSaving(true);
    setSubmitError(null);
    const error = await onConfirm({ mediaId: selected.id, altText: parsed.data });
    setSaving(false);
    if (error) {
      setSubmitError(error);
      return;
    }
    confirmedRef.current = true;
    handleOpenChange(false);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          title="Pilih sampul"
          className="sm:max-w-[900px]"
          onCloseAutoFocus={(event) => {
            if (confirmedRef.current) {
              confirmedRef.current = false;
              event.preventDefault();
            }
          }}
        >
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="min-w-0 flex-1">
              <label htmlFor={searchId} className="sr-only">
                Cari gambar
              </label>
              <Input
                id={searchId}
                type="search"
                value={query}
                maxLength={100}
                placeholder="Cari…"
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <Button variant="secondary" size="md" onClick={() => setUploadOpen(true)}>
              Unggah baru
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-5 lg:flex-row">
            <div className="min-w-0 flex-1">
              {loadError ? (
                <p role="alert" className="text-sm text-danger">
                  {loadError}
                </p>
              ) : items === null ? (
                <p className="text-sm text-text-muted">Memuat gambar…</p>
              ) : items.length === 0 ? (
                <p className="text-sm text-text-muted">
                  {query.trim() === "" ? "Belum ada gambar. Unggah gambar baru." : "Tidak ada gambar yang cocok."}
                </p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Gambar">
                  {items.map((asset) => {
                    const isSelected = selected?.id === asset.id;
                    return (
                      <li key={asset.id}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => choose(asset)}
                          className={cn(
                            "flex w-full flex-col overflow-hidden rounded-card border bg-surface text-left",
                            isSelected ? "border-text ring-1 ring-text" : "border-border hover:border-border-strong",
                          )}
                        >
                          <MediaThumb asset={asset} className="aspect-[16/10] w-full" />
                          <span className="flex flex-col gap-0.5 px-2.5 py-2">
                            <span className="truncate text-sm font-bold text-text">{asset.filename}</span>
                            <span className="font-mono text-[11px] text-text-meta">{mediaMetaLine(asset)}</span>
                            <span
                              className={cn(
                                "font-mono text-[11px] font-medium tracking-[0.06em]",
                                asset.usageCount > 0 ? "text-success" : "text-pending-tint-text",
                              )}
                            >
                              {usageBadgeText(asset.usageCount)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-col rounded-card bg-surface-2 p-4 lg:w-[240px] lg:shrink-0">
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-text-subtle uppercase">
                Dipilih
              </p>
              {selected ? (
                <>
                  <MediaThumb asset={selected} className="mt-3 aspect-[16/10] w-full rounded-control" />
                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <label htmlFor={altId} className="text-sm font-bold text-text">
                      Teks alternatif
                    </label>
                    <span className="font-mono text-xs text-text-meta">
                      {alt.length} / {ALT_TEXT_MAX}
                    </span>
                  </div>
                  <Textarea
                    id={altId}
                    value={alt}
                    rows={3}
                    maxLength={ALT_TEXT_MAX}
                    aria-invalid={altError ? true : undefined}
                    aria-describedby={altHintId}
                    onChange={(event) => {
                      setAlt(event.target.value);
                      setAltError(null);
                    }}
                    className="mt-2"
                  />
                  <p id={altHintId} className={cn("mt-1 text-xs", altError ? "text-danger" : "text-text-meta")}>
                    {altError ?? "Teks alt yang diubah di sini hanya berlaku untuk sampul ini."}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-text-muted">Pilih satu gambar.</p>
              )}
              {submitError ? (
                <p role="alert" className="mt-3 text-sm text-danger">
                  {submitError}
                </p>
              ) : null}
              <Button
                variant="dark"
                size="md"
                className="mt-4"
                onClick={confirm}
                disabled={!selected}
                loading={saving}
                loadingLabel="Memasang…"
              >
                Pasang sampul
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <MediaUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={(asset) => {
          setItems((current) => [asset, ...(current ?? []).filter((item) => item.id !== asset.id)]);
          choose(asset);
        }}
      />
    </>
  );
}
