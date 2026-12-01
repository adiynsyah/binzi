/*
 * /cms/media body (card S1-06 §5; screens 24a, 24t, 360). Server component:
 * search is a plain GET form, tabs / cards / "Muat 24 lagi" are links, so
 * every state is a URL (the URL is the contract — S5-06 pattern). Client
 * islands: Urut, Unggah (24c), and the detail host (panel / sheet / dialog).
 *
 * Grid: 2 columns < 640, 3 at 640–1023 (24t), 4 from 1024. From 1280 the
 * DETAIL ASET panel sits on the right (24a).
 *
 * Deviation noted in the PR: the search box and "Unggah" live in the page
 * header row (as on /cms/pengguna), not in the shared CMS topbar, which
 * only carries the breadcrumb.
 */
import { Check } from "lucide-react";
import Link from "next/link";
import { useId } from "react";

import { CMS_HEADING_CLASS } from "@/components/cms/cms-pages";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MEDIA_MAX_SHOWN, MEDIA_PAGE_SIZE, type MediaFilter } from "@/modules/media/schema";
import type { MediaAssetDTO, MediaListDTO } from "@/modules/media/service";

import { MediaSortSelect, MediaUploadButton } from "./media-controls";
import { MediaDetailHost } from "./media-detail-host";
import {
  formatBytes,
  formatCount,
  MEDIA_TYPE_LABEL,
  mediaListHref,
  mediaMetaLine,
  usageBadgeText,
  type MediaListState,
} from "./media-format";
import { MediaThumb } from "./media-thumb";

const TABS: { value: MediaFilter; label: string; countKey: keyof MediaListDTO["counts"] }[] = [
  { value: "semua", label: "Semua", countKey: "semua" },
  { value: "gambar", label: "Gambar", countKey: "gambar" },
  { value: "video", label: "Video", countKey: "video" },
  { value: "tidak-dipakai", label: "Tidak dipakai", countKey: "tidakDipakai" },
];

function MediaCard({
  asset,
  href,
  selected,
}: {
  asset: MediaAssetDTO;
  href: string;
  selected: boolean;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      replace
      prefetch={false}
      aria-current={selected ? "true" : undefined}
      aria-label={`${asset.filename}, ${MEDIA_TYPE_LABEL[asset.type].toLowerCase()}, ${mediaMetaLine(asset)}, ${usageBadgeText(asset.usageCount).toLowerCase()}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-card border bg-surface",
        selected ? "border-text ring-1 ring-text" : "border-border hover:border-border-strong",
      )}
    >
      <div className="relative">
        <MediaThumb asset={asset} className="aspect-[16/10] w-full" />
        <span className="absolute top-2 left-2 rounded-sm bg-ink-surface px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-[0.08em] text-ink-surface-text uppercase">
          {MEDIA_TYPE_LABEL[asset.type]}
        </span>
        {selected ? (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 grid size-5 place-items-center rounded-sm bg-surface text-text"
          >
            <Check className="size-3.5" />
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 px-2.5 py-2.5">
        <span className="truncate text-sm font-bold text-text">{asset.filename}</span>
        <span className="font-mono text-[11px] text-text-meta">{mediaMetaLine(asset)}</span>
        <span
          className={cn(
            "mt-0.5 font-mono text-[11px] font-medium tracking-[0.06em]",
            asset.usageCount > 0 ? "text-success" : "text-pending-tint-text",
          )}
        >
          {usageBadgeText(asset.usageCount)}
        </span>
      </div>
    </Link>
  );
}

export function MediaLibrary({ data }: { data: MediaListDTO }) {
  const searchId = useId();
  const state: MediaListState = {
    q: data.query.q,
    saring: data.query.saring,
    urut: data.query.urut,
    tampil: data.query.tampil,
    aset: data.selected?.id,
  };
  const withoutSelection = { ...state, aset: undefined };
  const canLoadMore = data.items.length < data.total && data.query.tampil < MEDIA_MAX_SHOWN;
  const filtered = data.query.q !== "" || data.query.saring !== "semua";

  return (
    <div className="pb-24 xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-7 xl:pb-8">
      <div className="min-w-0">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 lg:shrink-0">
            <h1 className={CMS_HEADING_CLASS}>Media</h1>
            <p className="mt-1 text-[15px] text-text-muted">
              {formatCount(data.summary.images)} gambar · {formatCount(data.summary.videos)} video ·{" "}
              {formatBytes(data.summary.totalBytes)} dari {formatBytes(data.summary.quotaBytes)}
            </p>
          </div>
          <div className="flex w-full items-start gap-3 lg:max-w-[420px] lg:min-w-0 lg:flex-1">
            <form role="search" method="get" action="/cms/media" className="min-w-0 flex-1">
              <label htmlFor={searchId} className="sr-only">
                Cari media
              </label>
              <Input
                id={searchId}
                type="search"
                name="q"
                defaultValue={data.query.q}
                maxLength={100}
                placeholder="Cari nama file atau teks alt…"
              />
              {data.query.saring !== "semua" ? (
                <input type="hidden" name="saring" value={data.query.saring} />
              ) : null}
              {data.query.urut !== "terbaru" ? (
                <input type="hidden" name="urut" value={data.query.urut} />
              ) : null}
            </form>
            <MediaUploadButton />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Saring media" className="min-w-0 overflow-x-auto">
            <ul className="flex gap-2 pb-1">
              {TABS.map((tab) => {
                const active = data.query.saring === tab.value;
                return (
                  <li key={tab.value} className="shrink-0">
                    <Link
                      href={mediaListHref({ ...withoutSelection, saring: tab.value, tampil: MEDIA_PAGE_SIZE })}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex min-h-(--height-touch-min) items-center gap-2 rounded-pill border px-4 text-sm font-bold whitespace-nowrap",
                        active
                          ? "border-text bg-text text-surface"
                          : tab.value === "tidak-dipakai"
                            ? "border-warning-tint-line bg-pending-tint text-text hover:brightness-95"
                            : "border-border-strong bg-surface text-text hover:bg-fill",
                      )}
                    >
                      {tab.label}
                      <span className={cn("font-mono text-xs font-medium", active ? "text-surface" : "text-text-meta")}>
                        {formatCount(data.counts[tab.countKey])}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <MediaSortSelect state={withoutSelection} />
        </div>

        {data.items.length === 0 ? (
          <div className="mt-4 rounded-card border border-border bg-surface p-6">
            <p className="font-bold text-text">
              {filtered ? "Tidak ada aset yang cocok." : "Belum ada media."}
            </p>
            {data.query.q !== "" ? (
              <Link
                href={mediaListHref({ ...withoutSelection, q: "", tampil: MEDIA_PAGE_SIZE })}
                className="mt-2 inline-flex min-h-(--height-touch-min) items-center text-sm font-bold text-primary-deep underline underline-offset-2"
              >
                Hapus pencarian
              </Link>
            ) : !filtered ? (
              <p className="mt-1 text-sm text-text-muted">
                Unggah gambar untuk dipakai sebagai sampul kursus.
              </p>
            ) : null}
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {data.items.map((asset) => (
              <li key={asset.id}>
                <MediaCard
                  asset={asset}
                  href={mediaListHref({ ...state, aset: asset.id })}
                  selected={asset.id === data.selected?.id}
                />
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-text-muted">
            {formatCount(data.items.length)} dari {formatCount(data.total)}
          </p>
          {canLoadMore ? (
            <Link
              href={mediaListHref({ ...state, tampil: data.query.tampil + MEDIA_PAGE_SIZE })}
              scroll={false}
              className="inline-flex min-h-(--height-touch-min) items-center rounded-control border border-border-strong bg-surface px-4 text-sm font-bold text-text hover:bg-fill"
            >
              Muat 24 lagi
            </Link>
          ) : null}
        </div>
      </div>

      <MediaDetailHost selected={data.selected} closeHref={mediaListHref(withoutSelection)} />
    </div>
  );
}
