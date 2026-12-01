"use client";

/*
 * DETAIL ASET (24a right panel; the same content in the 24t "Detail"
 * dialog and the 360 full-screen dialog) — card S1-06 §5.
 *
 * Name · meta (dimensions · size · date WIB · uploader) · Teks alternatif
 * with an "n / 125" counter + Simpan (owner or ADMIN+, else read-only) ·
 * "Dipakai di N tempat" · Salin tautan · Hapus… (owner or ADMIN+).
 * Not rendered: "Ganti file" and its footnote, "WEBP OTOMATIS" (round 2).
 */
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatWibDate } from "@/lib/datetime";
import { ALT_TEXT_MAX, altTextField } from "@/modules/media/schema";
import type { MediaDetailDTO } from "@/modules/media/service";

import { MediaDeleteDialog, MediaUsageList } from "./media-delete-dialog";
import { formatBytes, mediaSrc } from "./media-format";
import { MediaThumb } from "./media-thumb";

export function mediaDetailMeta(asset: MediaDetailDTO): string {
  return [
    asset.width !== null && asset.height !== null ? `${asset.width}×${asset.height}` : null,
    formatBytes(asset.sizeBytes),
    formatWibDate(new Date(asset.createdAt)),
    asset.uploaderName,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function MediaDetail({
  asset,
  onDeleted,
}: {
  asset: MediaDetailDTO;
  /** After a successful delete (the caller drops ?aset= and refreshes). */
  onDeleted: () => void;
}) {
  const router = useRouter();
  const altId = useId();
  const counterId = useId();
  const [alt, setAlt] = useState(asset.altText ?? "");
  const [saving, setSaving] = useState(false);
  const [altError, setAltError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function saveAlt() {
    const parsed = altTextField.safeParse(alt);
    if (!parsed.success) {
      setAltError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setSaving(true);
    setAltError(null);
    setSaved(false);
    try {
      const response = await fetch(`/api/cms/media/${asset.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ altText: parsed.data }),
      });
      if (response.ok) {
        setAlt(parsed.data);
        setSaved(true);
        router.refresh();
      } else {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string; fields?: { message: string }[] };
        } | null;
        setAltError(
          body?.error?.fields?.[0]?.message ?? body?.error?.message ?? "Gagal menyimpan. Coba lagi.",
        );
      }
    } catch {
      setAltError("Gagal menyimpan. Periksa koneksi, lalu coba lagi.");
    }
    setSaving(false);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(mediaSrc(asset.id), window.location.origin).toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col">
      <MediaThumb
        asset={asset}
        alt={asset.altText ?? ""}
        className="aspect-[16/10] w-full rounded-card"
      />
      <h2 className="wrap-anywhere mt-4 text-[15px] font-black text-text">{asset.filename}</h2>
      <p className="mt-1 font-mono text-[11px] font-medium tracking-[0.06em] text-text-meta uppercase">
        {mediaDetailMeta(asset)}
      </p>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={altId} className="text-sm font-bold text-text">
            Teks alternatif
          </label>
          <span id={counterId} className="font-mono text-xs text-text-meta">
            {alt.length} / {ALT_TEXT_MAX}
          </span>
        </div>
        {asset.actions.canEditAlt ? (
          <>
            <Textarea
              id={altId}
              value={alt}
              rows={3}
              maxLength={ALT_TEXT_MAX}
              aria-describedby={counterId}
              aria-invalid={altError ? true : undefined}
              onChange={(event) => {
                setAlt(event.target.value);
                setSaved(false);
              }}
              className="mt-2"
            />
            {altError ? (
              <p role="alert" className="mt-1 text-sm text-danger">
                {altError}
              </p>
            ) : null}
            <div className="mt-2 flex items-center gap-3">
              <Button
                variant="secondary"
                size="md"
                onClick={saveAlt}
                loading={saving}
                loadingLabel="Menyimpan…"
                disabled={alt === (asset.altText ?? "")}
              >
                Simpan
              </Button>
              {saved ? (
                <span role="status" className="text-sm text-success">
                  Tersimpan
                </span>
              ) : null}
            </div>
          </>
        ) : (
          <p id={altId} className="mt-2 rounded-control border border-border bg-surface-2 px-3 py-2 text-sm text-text">
            {asset.altText ?? "—"}
          </p>
        )}
        <p className="mt-2 text-xs text-text-meta">
          Menjadi bawaan saat aset dipakai ulang; tetap bisa diganti per artikel.
        </p>
      </div>

      <div className="mt-5">
        <p className="flex items-center gap-2 text-sm font-bold text-text">
          Dipakai di
          <span
            className={
              asset.usages.length > 0
                ? "rounded-pill bg-success-tint px-2 py-0.5 text-xs font-bold text-success-tint-text"
                : "rounded-pill bg-fill px-2 py-0.5 text-xs font-bold text-text-meta"
            }
          >
            {asset.usages.length} tempat
          </span>
        </p>
        {asset.usages.length > 0 ? (
          <div className="mt-2">
            <MediaUsageList usages={asset.usages} />
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <Button variant="secondary" size="md" onClick={copyLink}>
          {copied ? "Tautan disalin" : "Salin tautan"}
        </Button>
        {asset.actions.canDelete ? (
          <Button
            variant="secondary"
            size="md"
            onClick={() => setDeleteOpen(true)}
            className="border-danger-tint-line text-danger"
          >
            Hapus…
          </Button>
        ) : null}
      </div>

      {asset.actions.canDelete ? (
        <MediaDeleteDialog
          asset={asset}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onDeleted={onDeleted}
        />
      ) : null}
    </div>
  );
}
