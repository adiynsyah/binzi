// @vitest-environment jsdom
import "../ui/test-env";

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MediaAssetDTO } from "@/modules/media/service";

import { CourseCoverBlock } from "./course-cover-block";

// Card S1-06 §5 (21g SAMPUL + the 24d-style picker): empty / filled /
// read-only shapes, the picker's image-only list, the alt prefilled from
// the asset (per use, editable, required), PUT on "Pasang sampul",
// DELETE on "Lepas", refresh after each.

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh }),
}));

const COURSE_ID = "c0000000-0000-4000-8000-000000000001";
const COVER = {
  id: "0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e",
  alt: "Alt sampul kursus",
  width: 1600,
  height: 900,
};

function image(id: string, filename: string, altText: string): MediaAssetDTO {
  return {
    id,
    type: "IMAGE",
    filename,
    mimeType: "image/png",
    sizeBytes: 1000,
    width: 160,
    height: 90,
    durationSeconds: null,
    altText,
    createdAt: "2026-12-02T03:00:00.000Z",
    uploaderName: "Editor",
    usageCount: 0,
    actions: { canEditAlt: true, canDelete: true },
  };
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});

describe("CourseCoverBlock", () => {
  it("DRAFT without a cover → '+ Pilih dari media'", () => {
    render(<CourseCoverBlock course={{ id: COURSE_ID, cover: null }} editable />);
    expect(screen.getByRole("heading", { name: "Sampul" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "+ Pilih dari media" })).toBeTruthy();
  });

  it("DRAFT with a cover → image with its alt + Ganti / Lepas", () => {
    render(<CourseCoverBlock course={{ id: COURSE_ID, cover: COVER }} editable />);
    const img = screen.getByRole("img", { name: "Alt sampul kursus" });
    expect(img.getAttribute("src")).toBe(`/media/${COVER.id}`);
    expect(screen.getByRole("button", { name: "Ganti" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lepas" })).toBeTruthy();
  });

  it("not DRAFT → read-only, no buttons", () => {
    const { rerender } = render(
      <CourseCoverBlock course={{ id: COURSE_ID, cover: COVER }} editable={false} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<CourseCoverBlock course={{ id: COURSE_ID, cover: null }} editable={false} />);
    expect(screen.getByText("Belum ada sampul")).toBeTruthy();
  });

  it("Lepas → DELETE …/cover → refresh", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: {} }), { status: 200 }));
    render(<CourseCoverBlock course={{ id: COURSE_ID, cover: COVER }} editable />);
    fireEvent.click(screen.getByRole("button", { name: "Lepas" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(`/api/cms/courses/${COURSE_ID}/cover`, { method: "DELETE" });
  });

  it("picker: lists images, prefills the asset alt, requires alt, PUTs the choice", async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.startsWith("/api/cms/media")) {
        return new Response(
          JSON.stringify({
            data: [
              image("11111111-1111-4111-8111-111111111111", "satu.png", "Alt bawaan satu"),
              image("22222222-2222-4222-8222-222222222222", "dua.png", "Alt bawaan dua"),
            ],
          }),
          { status: 200 },
        );
      }
      expect(init?.method).toBe("PUT");
      return new Response(JSON.stringify({ data: {} }), { status: 200 });
    });

    render(<CourseCoverBlock course={{ id: COURSE_ID, cover: null }} editable />);
    fireEvent.click(screen.getByRole("button", { name: "+ Pilih dari media" }));
    const dialog = await screen.findByRole("dialog", { name: "Pilih sampul" });
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/cms/media?jenis=gambar");

    const pasang = within(dialog).getByRole("button", { name: "Pasang sampul" });
    expect((pasang as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(await within(dialog).findByRole("button", { name: /dua\.png/ }));
    const alt = within(dialog).getByRole("textbox", { name: "Teks alternatif" }) as HTMLTextAreaElement;
    expect(alt.value).toBe("Alt bawaan dua");

    fireEvent.change(alt, { target: { value: "   " } });
    fireEvent.click(pasang);
    expect(within(dialog).getByText("Tulis teks alternatif dulu.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.change(alt, { target: { value: " Alt khusus sampul " } });
    fireEvent.click(pasang);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    const put = fetchMock.mock.calls.find(([url]) => url === `/api/cms/courses/${COURSE_ID}/cover`);
    expect(JSON.parse(put![1].body)).toEqual({
      mediaId: "22222222-2222-4222-8222-222222222222",
      altText: "Alt khusus sampul",
    });
  });
});

describe("CourseCoverBlock focus after a change (review PR 164)", () => {
  it("Lepas → once the refreshed props have no cover, focus lands on '+ Pilih dari media'", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: {} }), { status: 200 }));
    const { rerender } = render(<CourseCoverBlock course={{ id: COURSE_ID, cover: COVER }} editable />);
    fireEvent.click(screen.getByRole("button", { name: "Lepas" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    rerender(<CourseCoverBlock course={{ id: COURSE_ID, cover: null }} editable />);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "+ Pilih dari media" })),
    );
  });

  it("Pasang sampul → once the refreshed props carry the cover, focus lands on 'Ganti'", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.startsWith("/api/cms/media")
        ? new Response(
            JSON.stringify({ data: [image("11111111-1111-4111-8111-111111111111", "satu.png", "Alt satu")] }),
            { status: 200 },
          )
        : new Response(JSON.stringify({ data: {} }), { status: 200 }),
    );
    const { rerender } = render(<CourseCoverBlock course={{ id: COURSE_ID, cover: null }} editable />);
    fireEvent.click(screen.getByRole("button", { name: "+ Pilih dari media" }));
    const dialog = await screen.findByRole("dialog", { name: "Pilih sampul" });
    fireEvent.click(await within(dialog).findByRole("button", { name: /satu\.png/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Pasang sampul" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    rerender(<CourseCoverBlock course={{ id: COURSE_ID, cover: COVER }} editable />);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ganti" })),
    );
  });
});
