"use client";

/*
 * 24b — delete ONE asset (card S1-06 §5, decision 10). Two states:
 *   - refused: the asset is still used → the places it is used + "Tutup".
 *     Shown up front when the detail already lists usages, and again when
 *     the server answers 409 (usage may have changed since the page
 *     rendered) with the server's list. "Ganti file…" is not rendered
 *     (round 2), so the body sentence drops "atau ganti filenya".
 *   - confirm: "Hapus permanen dari penyimpanan?" + "Batal" / "Hapus".
 * Bulk delete (24b's second state for many assets) is out of scope.
 */
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { MediaDetailDTO, MediaUsageDTO } from "@/modules/media/service";

import {
  formatBytes,
  usageKindLabel,
  usagePlaceLabel,
} from "./media-format";
import { MediaThumb } from "./media-thumb";

const EYEBROW =
  "order-first mb-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase";

export function MediaUsageList({ usages }: { usages: MediaUsageDTO[] }) {
  return (
    <ul className="flex flex-col">
      {usages.map((usage) => (
        <li
          key={usage.href}
          className="flex items-start gap-3 border-b border-border-soft py-3 last:border-b-0"
        >
          <span className="shrink-0 rounded-pill bg-fill px-2 py-0.5 text-xs font-bold text-text-meta">
            {usageKindLabel(usage)}
          </span>
          <span className="min-w-0">
            <Link
              href={usage.href}
              className="wrap-anywhere text-sm font-bold text-text hover:underline"
            >
              {usage.title}
            </Link>
            <span className="mt-0.5 block font-mono text-[11px] font-medium tracking-[0.08em] text-text-meta">
              {usagePlaceLabel(usage)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MediaDeleteDialog({
  asset,
  open,
  onOpenChange,
  onDeleted,
}: {
  asset: MediaDetailDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  const [refusedWith, setRefusedWith] = useState<MediaUsageDTO[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usages = refusedWith ?? (asset.usages.length > 0 ? asset.usages : null);

  function handleOpenChange(next: boolean) {
    if (pending) return;
    if (!next) {
      setRefusedWith(null);
      setError(null);
    }
    onOpenChange(next);
  }

  async function confirmDelete() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/cms/media/${asset.id}`, { method: "DELETE" });
      if (response.status === 204) {
        setPending(false);
        onOpenChange(false);
        onDeleted();
        return;
      }
      const body = (await response.json().catch(() => null)) as {
        usages?: MediaUsageDTO[];
        error?: { message?: string };
      } | null;
      if (response.status === 409 && body?.usages) {
        setRefusedWith(body.usages);
      } else {
        setError(body?.error?.message ?? "Aset gagal dihapus. Coba lagi.");
      }
    } catch {
      setError("Aset gagal dihapus. Periksa koneksi, lalu coba lagi.");
    }
    setPending(false);
  }

  if (usages) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          title={`Gambar ini masih dipakai di ${usages.length} tempat`}
          description="Menghapusnya akan meninggalkan gambar rusak di halaman yang sudah terbit. Lepaskan dulu dari tempat-tempat ini."
        >
          <p className={`${EYEBROW} text-danger`}>Tidak bisa dihapus</p>
          <div className="mt-4">
            <MediaUsageList usages={usages} />
          </div>
          <div className="mt-5 flex justify-end">
            <Button variant="secondary" size="md" onClick={() => handleOpenChange(false)}>
              Tutup
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent title="Hapus permanen dari penyimpanan?">
        <p className={`${EYEBROW} text-text-meta`}>Hapus aset</p>
        <div className="mt-4 flex items-center gap-3">
          <MediaThumb asset={asset} className="h-10 w-14 shrink-0 rounded-sm" />
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-text">
            {asset.filename}
          </span>
          <span className="shrink-0 font-mono text-xs text-text-meta">
            {formatBytes(asset.sizeBytes)}
          </span>
        </div>
        <p className="mt-4 text-text-muted">
          Gambar ini tidak dipakai di mana pun. File tidak bisa dipulihkan; tindakan tercatat di
          audit log.
        </p>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" size="md" onClick={() => handleOpenChange(false)} disabled={pending}>
            Batal
          </Button>
          <Button
            variant="danger"
            size="md"
            onClick={confirmDelete}
            loading={pending}
            loadingLabel="Menghapus…"
          >
            Hapus
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
