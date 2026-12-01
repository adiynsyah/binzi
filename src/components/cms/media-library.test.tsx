// @vitest-environment jsdom
import "../ui/test-env";

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MediaAssetDTO, MediaDetailDTO, MediaListDTO } from "@/modules/media/service";

import { MediaDeleteDialog } from "./media-delete-dialog";
import { MediaDetail } from "./media-detail";
import { formatBytes, mediaListHref, usageBadgeText } from "./media-format";
import { MediaLibrary } from "./media-library";
import { precheckFile } from "./media-upload-dialog";

// Card S1-06 §5 (24a–24c, 24t): formatting, the URL contract, tabs with
// counts, "N dari total · Muat 24 lagi", the detail panel (alt counter,
// owner-only actions, no "Ganti file"/"WEBP"), both 24b states and the
// 409 switch, and the upload pre-check.

const mockRouter = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  // jsdom has no matchMedia: behave like a ≥ 1280 desktop.
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});

function asset(overrides: Partial<MediaAssetDTO> = {}): MediaAssetDTO {
  return {
    id: "0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e",
    type: "IMAGE",
    filename: "gambar-netral.png",
    mimeType: "image/png",
    sizeBytes: 188_416,
    width: 1600,
    height: 900,
    durationSeconds: null,
    altText: "Teks alternatif netral",
    createdAt: "2026-12-02T03:00:00.000Z",
    uploaderName: "Editor Satu",
    usageCount: 0,
    actions: { canEditAlt: true, canDelete: true },
    ...overrides,
  };
}

function detail(overrides: Partial<MediaDetailDTO> = {}): MediaDetailDTO {
  return { ...asset(), usages: [], ...overrides };
}

function listData(overrides: Partial<MediaListDTO> = {}): MediaListDTO {
  return {
    items: [asset(), asset({ id: "1b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e", filename: "lain.jpg", usageCount: 2 })],
    total: 30,
    counts: { semua: 30, gambar: 28, video: 2, tidakDipakai: 5 },
    summary: { images: 28, videos: 2, totalBytes: 1.4 * 1024 ** 3, quotaBytes: 10 * 1024 ** 3 },
    query: { q: "", saring: "semua", urut: "terbaru", tampil: 24, aset: undefined },
    selected: null,
    ...overrides,
  };
}

describe("media-format", () => {
  it("formats sizes 1024-based with a decimal comma", () => {
    expect(formatBytes(188_416)).toBe("184 KB");
    expect(formatBytes(1.4 * 1024 ** 3)).toBe("1,4 GB");
    expect(formatBytes(10 * 1024 ** 3)).toBe("10 GB");
  });

  it("usage badge text", () => {
    expect(usageBadgeText(2)).toBe("2× PAKAI");
    expect(usageBadgeText(0)).toBe("TIDAK DIPAKAI");
  });

  it("list URLs drop defaults", () => {
    expect(mediaListHref({ q: "", saring: "semua", urut: "terbaru", tampil: 24 })).toBe("/cms/media");
    expect(
      mediaListHref({ q: "a b", saring: "tidak-dipakai", urut: "nama", tampil: 48, aset: "x" }),
    ).toBe("/cms/media?q=a+b&saring=tidak-dipakai&urut=nama&tampil=48&aset=x");
  });
});

describe("MediaLibrary (24a)", () => {
  it("summary, tabs with counts (Semua current), cards, N dari total + Muat 24 lagi", () => {
    render(<MediaLibrary data={listData()} />);
    expect(screen.getByText("28 gambar · 2 video · 1,4 GB dari 10 GB")).toBeTruthy();

    const tabs = within(screen.getByRole("navigation", { name: "Saring media" }));
    expect(tabs.getByRole("link", { name: /Semua\s*30/ }).getAttribute("aria-current")).toBe("page");
    expect(tabs.getByRole("link", { name: /Tidak dipakai\s*5/ }).getAttribute("href")).toBe(
      "/cms/media?saring=tidak-dipakai",
    );

    expect(screen.getByText("TIDAK DIPAKAI")).toBeTruthy();
    expect(screen.getByText("2× PAKAI")).toBeTruthy();
    expect(screen.getByText("2 dari 30")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Muat 24 lagi" }).getAttribute("href")).toBe(
      "/cms/media?tampil=48",
    );
  });

  it("no 'Muat 24 lagi' when everything is shown; empty search state offers clearing", () => {
    render(
      <MediaLibrary
        data={listData({
          items: [],
          total: 0,
          query: { q: "zzz", saring: "semua", urut: "terbaru", tampil: 24, aset: undefined },
        })}
      />,
    );
    expect(screen.queryByRole("link", { name: "Muat 24 lagi" })).toBeNull();
    expect(screen.getByText("Tidak ada aset yang cocok.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Hapus pencarian" }).getAttribute("href")).toBe("/cms/media");
  });

  it("a card links to ?aset= keeping the other parameters", () => {
    render(
      <MediaLibrary
        data={listData({ query: { q: "", saring: "gambar", urut: "nama", tampil: 24, aset: undefined } })}
      />,
    );
    const card = screen.getByRole("link", { name: /^gambar-netral\.png/ });
    expect(card.getAttribute("href")).toBe(
      "/cms/media?saring=gambar&urut=nama&aset=0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e",
    );
  });
});

describe("MediaDetail (24a panel)", () => {
  it("alt counter n / 125, uploader + size meta, no 'Ganti file' and no WEBP note", () => {
    render(<MediaDetail asset={detail()} onDeleted={() => undefined} />);
    expect(screen.getByText("22 / 125")).toBeTruthy();
    expect(screen.getByText(/1600×900 · 184 KB · .* · Editor Satu/)).toBeTruthy();
    expect(screen.queryByText(/Ganti file/)).toBeNull();
    expect(screen.queryByText(/WEBP/i)).toBeNull();
    expect(screen.getByRole("button", { name: "Salin tautan" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hapus…" })).toBeTruthy();
  });

  it("an asset of someone else (flags false): alt read-only, no Hapus…", () => {
    render(
      <MediaDetail
        asset={detail({ actions: { canEditAlt: false, canDelete: false } })}
        onDeleted={() => undefined}
      />,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Simpan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Hapus…" })).toBeNull();
  });

  it("Simpan PATCHes the trimmed alt and refreshes", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: {} }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<MediaDetail asset={detail()} onDeleted={() => undefined} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "  Alt baru  " } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(mockRouter.refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cms/media/0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ altText: "Alt baru" }) }),
    );
  });

  it("a blank alt is refused before any request", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<MediaDetail asset={detail()} onDeleted={() => undefined} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert").textContent).toBe("Tulis teks alternatif dulu.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("MediaDeleteDialog (24b)", () => {
  const usage = {
    kind: "COURSE_COVER" as const,
    title: "Kursus netral",
    status: "PUBLISHED" as const,
    href: "/cms/kursus/c-1",
  };

  it("in use → refused state with the places and only 'Tutup'", () => {
    render(
      <MediaDeleteDialog asset={detail({ usages: [usage] })} open onOpenChange={() => undefined} onDeleted={() => undefined} />,
    );
    expect(screen.getByText("Tidak bisa dihapus")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Gambar ini masih dipakai di 1 tempat" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Kursus netral" }).getAttribute("href")).toBe("/cms/kursus/c-1");
    expect(screen.getByText("SAMPUL · TERBIT")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Tutup" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Hapus" })).toBeNull();
    expect(screen.queryByText(/Ganti file/)).toBeNull();
  });

  it("unused → confirm; Hapus → DELETE 204 → onDeleted", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    const onDeleted = vi.fn();
    render(<MediaDeleteDialog asset={detail()} open onOpenChange={() => undefined} onDeleted={onDeleted} />);
    expect(screen.getByRole("heading", { name: "Hapus permanen dari penyimpanan?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
  });

  it("a 409 from the server switches to the refused state with ITS list", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ error: { code: "CONFLICT", message: "x" }, usages: [usage] }),
            { status: 409 },
          ),
      ),
    );
    render(<MediaDeleteDialog asset={detail()} open onOpenChange={() => undefined} onDeleted={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(await screen.findByText("Tidak bisa dihapus")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Kursus netral" })).toBeTruthy();
  });
});

describe("precheckFile (24c)", () => {
  it("video → the library-only message; other types → images only; > 4 MB → size copy", () => {
    expect(precheckFile({ type: "video/mp4", size: 10 })).toBe(
      "Media library hanya menerima gambar JPG, PNG, atau WEBP.",
    );
    expect(precheckFile({ type: "image/svg+xml", size: 10 })).toBe("Hanya gambar JPG, PNG, atau WEBP.");
    expect(precheckFile({ type: "image/gif", size: 10 })).toBe("Hanya gambar JPG, PNG, atau WEBP.");
    expect(precheckFile({ type: "image/png", size: 4 * 1024 * 1024 + 1 })).toBe(
      "Maks. 4 MB untuk gambar. Perkecil dulu, atau unggah sebagai JPG.",
    );
    expect(precheckFile({ type: "image/webp", size: 4 * 1024 * 1024 })).toBeNull();
    expect(precheckFile({ type: "", size: 10 })).toBeNull(); // server decides
  });
});
