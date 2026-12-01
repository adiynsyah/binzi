"use client";

/*
 * 24c "Unggah ke media" (card S1-06 §5). Drop several files or pick them;
 * every image asks for its alt text BEFORE it is sent (decision 5), then
 * the queue uploads ONE file per request, in order (decision 2), with
 * per-file progress from XHR upload.onprogress and a per-file reason when
 * a file is refused.
 *
 * Client checks (type, 4 MB) only spare a pointless upload — the server
 * re-checks everything from the bytes (magic bytes, size, dimensions, alt)
 * and its message is what the row shows.
 *
 * Copy: 24c with "5 MB" → "4 MB" (decision 2); the video half of the hint,
 * the WEBP sentence and the "Video tetap bisa diunggah dari editor materi"
 * sentence are not rendered (decisions 4 and 15 — video upload does not
 * exist yet, S1-05; review PR 164); the upload button label is an agent
 * proposal (listed in the PR).
 */
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_IMAGE_TYPES,
  altTextField,
  MEDIA_IMAGE_MAX_BYTES,
  UPLOAD_MESSAGES,
} from "@/modules/media/schema";
import type { MediaAssetDTO } from "@/modules/media/service";

import { formatBytes } from "./media-format";

type ItemState = "ready" | "uploading" | "done" | "rejected";

type UploadItem = {
  key: string;
  file: File;
  alt: string;
  altError: string | null;
  state: ItemState;
  loaded: number;
  message: string | null;
};

type UploadResult =
  | { ok: true; asset: MediaAssetDTO }
  | { ok: false; field: "altText" | null; message: string };

/** Client-side pre-check; null = send it to the server. */
export function precheckFile(file: Pick<File, "type" | "size">): string | null {
  if (file.type.startsWith("video/")) return UPLOAD_MESSAGES.video;
  if (
    file.type !== "" &&
    !(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)
  ) {
    return UPLOAD_MESSAGES.notImage;
  }
  if (file.size > MEDIA_IMAGE_MAX_BYTES) return UPLOAD_MESSAGES.tooLarge;
  return null;
}

type ErrorBody = {
  error?: { message?: string; fields?: { path: string; message: string }[] };
};

function uploadOne(
  file: File,
  altText: string,
  onProgress: (loaded: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve) => {
    const form = new FormData();
    form.append("file", file);
    form.append("altText", altText);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/cms/media");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.min(event.loaded, file.size));
    };
    xhr.onload = () => {
      const body = xhr.response as ({ data?: MediaAssetDTO } & ErrorBody) | null;
      if (xhr.status === 201 && body?.data) {
        resolve({ ok: true, asset: body.data });
        return;
      }
      const field = body?.error?.fields?.[0];
      resolve({
        ok: false,
        field: field?.path === "altText" ? "altText" : null,
        message:
          field?.message ??
          body?.error?.message ??
          "Unggahan gagal. Coba lagi.",
      });
    };
    xhr.onerror = () =>
      resolve({ ok: false, field: null, message: "Unggahan gagal. Periksa koneksi, lalu coba lagi." });
    xhr.send(form);
  });
}

let keyCounter = 0;

export function MediaUploadDialog({
  open,
  onOpenChange,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once per asset the server accepted. */
  onUploaded?: (asset: MediaAssetDTO) => void;
}) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();

  function update(key: string, patch: Partial<UploadItem>) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const added = Array.from(list).map((file): UploadItem => {
      keyCounter += 1;
      const refused = precheckFile(file);
      return {
        key: `f${keyCounter}`,
        file,
        alt: "",
        altError: null,
        state: refused ? "rejected" : "ready",
        loaded: 0,
        message: refused,
      };
    });
    setItems((current) => [...current, ...added]);
  }

  async function uploadQueue() {
    setRunning(true);
    // Sequential on purpose: one file per request, in list order.
    for (const item of items) {
      if (item.state !== "ready") continue;
      const alt = altTextField.safeParse(item.alt);
      if (!alt.success) {
        update(item.key, { altError: alt.error.issues[0]?.message ?? UPLOAD_MESSAGES.altRequired });
        continue;
      }
      update(item.key, { state: "uploading", altError: null, loaded: 0 });
      const result = await uploadOne(item.file, alt.data, (loaded) =>
        update(item.key, { loaded }),
      );
      if (result.ok) {
        update(item.key, { state: "done", loaded: item.file.size });
        onUploaded?.(result.asset);
      } else if (result.field === "altText") {
        update(item.key, { state: "ready", altError: result.message });
      } else {
        update(item.key, { state: "rejected", message: result.message });
      }
    }
    setRunning(false);
  }

  function handleOpenChange(next: boolean) {
    if (running) return; // never drop a request in flight
    if (!next) setItems([]);
    onOpenChange(next);
  }

  const readyCount = items.filter((item) => item.state === "ready").length;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent title="Unggah ke media" className="sm:max-w-[760px]">
        <p className="order-first mb-2 font-mono text-[11px] font-medium tracking-[0.14em] text-text-subtle uppercase">
          Unggah
        </p>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "mt-5 rounded-card border border-dashed px-4 py-7 text-center",
            dragging ? "border-text bg-fill" : "border-border-dashed bg-surface-2",
          )}
        >
          <p className="font-bold text-text">
            Seret file ke sini, atau{" "}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-describedby={hintId}
              className="min-h-(--height-touch-min) font-bold text-text underline underline-offset-2"
            >
              pilih dari perangkat
            </button>
          </p>
          <p id={hintId} className="mt-1 text-sm text-text-muted">
            Gambar JPG/PNG/WEBP maks. 4 MB
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>

        {items.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2" aria-label="File yang diunggah">
            {items.map((item) => (
              <UploadRow
                key={item.key}
                item={item}
                disabled={running}
                onAltChange={(alt) => update(item.key, { alt, altError: null })}
              />
            ))}
          </ul>
        ) : null}

        <p className="mt-4 rounded-card border border-dashed border-border-dashed px-4 py-3 text-sm text-text-muted">
          Teks alt diminta di sini karena gambar tanpa alt tidak lolos checklist terbit.
        </p>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" size="md" onClick={() => handleOpenChange(false)} disabled={running}>
            Tutup
          </Button>
          <Button
            variant="dark"
            size="md"
            onClick={uploadQueue}
            disabled={running || readyCount === 0}
          >
            {readyCount > 1 ? `Unggah ${readyCount} gambar` : "Unggah"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function UploadRow({
  item,
  disabled,
  onAltChange,
}: {
  item: UploadItem;
  disabled: boolean;
  onAltChange: (alt: string) => void;
}) {
  const altId = useId();
  const errorId = useId();
  const tone =
    item.state === "rejected"
      ? "border-danger-tint-line bg-danger-tint"
      : item.state === "done"
        ? "border-border bg-surface"
        : "border-warning-tint-line bg-warning-tint";
  const percent = item.file.size === 0 ? 0 : Math.round((item.loaded / item.file.size) * 100);

  return (
    <li className={cn("rounded-card border px-4 py-3", tone)}>
      <div className="flex min-w-0 items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-bold text-text">{item.file.name}</span>
        <span
          className={cn(
            "shrink-0 font-mono text-[11px] font-medium tracking-[0.06em] uppercase",
            item.state === "rejected" && "text-danger",
            item.state === "done" && "text-success",
            item.state === "uploading" && "text-success",
            item.state === "ready" && "text-pending-tint-text",
          )}
        >
          {item.state === "done"
            ? "Selesai"
            : item.state === "rejected"
              ? `${formatBytes(item.file.size)} · Ditolak`
              : item.state === "uploading"
                ? `${percent}% · ${formatBytes(item.loaded)} / ${formatBytes(item.file.size)}`
                : formatBytes(item.file.size)}
        </span>
      </div>

      {item.state === "uploading" ? (
        <div className="mt-2">
          <ProgressBar value={percent} label={`Progres ${item.file.name}`} />
        </div>
      ) : null}

      {item.state === "rejected" && item.message ? (
        <p className="mt-1 text-sm text-danger-tint-text">{item.message}</p>
      ) : null}

      {item.state === "ready" ? (
        <div className="mt-2">
          <label htmlFor={altId} className="sr-only">
            Teks alternatif untuk {item.file.name}
          </label>
          <Input
            id={altId}
            value={item.alt}
            maxLength={125}
            disabled={disabled}
            placeholder="Tulis teks alternatif… (wajib)"
            aria-invalid={item.altError ? true : undefined}
            aria-describedby={item.altError ? errorId : undefined}
            onChange={(event) => onAltChange(event.target.value)}
          />
          {item.altError ? (
            <p id={errorId} className="mt-1 text-sm text-danger">
              {item.altError}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
