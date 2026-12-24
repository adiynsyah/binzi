// @vitest-environment jsdom
import "../ui/test-env";

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RestartCourse } from "./restart-course";

// Card S5-07 §4–§5: the 7k block with the corrected copy, the 16a dialog
// (desktop ≥ 640 and the mobile sheet), the REQUIRED checkbox on both
// (owner decision P1), one POST with { confirm: true }, push to Kursus
// Saya with the banner param, and failures shown INSIDE the dialog.

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}));

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

let smUp = true;
vi.stubGlobal(
  "matchMedia",
  vi.fn().mockImplementation((query: string) => ({
    matches: smUp,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  })),
);

const COURSE_ID = "1f0c2a34-1111-4111-8111-111111111111";

function renderBlock(overrides: Partial<Parameters<typeof RestartCourse>[0]> = {}) {
  render(
    <RestartCourse
      courseId={COURSE_ID}
      courseTitle="Kursus Netral"
      cycle={1}
      lessonCount={6}
      lessonQuizCount={5}
      finalScorePercent={90}
      {...overrides}
    />,
  );
}

function openDialog() {
  fireEvent.click(screen.getByRole("button", { name: "Ulangi kursus" }));
  return screen.getByRole("dialog");
}

beforeEach(() => {
  pushMock.mockReset();
  fetchMock.mockReset();
  smUp = true;
});

describe("RestartCourse — blok 7k (copy terkoreksi)", () => {
  it("names what happens: progress to zero, every quiz once more, the old grade kept", () => {
    renderBlock({ cycle: 2 });
    const block = screen.getByRole("region", { name: "Ulangi kursus ini" });
    expect(block.textContent).toContain("Progress materi kembali ke nol dan semua quiz terbuka lagi — masing-masing tetap satu kesempatan.",
    );
    expect(block.textContent).toContain("Nilai siklus 2 tetap tersimpan di Nilai Saya sebagai riwayat. Nilai Akhir yang tampil akan diganti nilai siklus ke-3.",
    );
    // The outdated 7k promise is gone.
    expect(block.textContent).not.toMatch(/tidak ikut direset|tidak bisa diperbaiki/);
  });
});

describe("RestartCourse — dialog desktop (16a)", () => {
  it("shows real numbers and the warning with the current Nilai Akhir", () => {
    renderBlock();
    const dialog = openDialog();
    expect(screen.getByRole("dialog", { name: "Ulangi “Kursus Netral”?" })).toBe(dialog);
    expect(dialog.textContent).toContain("Anda akan memulai siklus ke-2 dari awal.");
    expect(dialog.textContent).toContain("Progress 6 materi kembali ke nol");
    expect(dialog.textContent).toContain("5 quiz materi dan Final Quiz, masing-masing tetap satu kesempatan.");
    expect(dialog.textContent).toContain("Nilai siklus 1 tidak hilang");
    expect(dialog.textContent).toContain("Nilai Akhir yang tampil akan diganti nilai siklus ke-2 — termasuk bila nilainya lebih rendah dari 90.",
    );
  });

  it("the checkbox is REQUIRED: confirm stays disabled and sends nothing until checked", () => {
    renderBlock();
    const dialog = openDialog();
    const confirm = within(dialog).getByRole("button", { name: "Ya, ulangi kursus" });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(confirm);
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(
      within(dialog).getByRole("checkbox", {
        name: "Saya mengerti nilai yang tampil akan digantikan siklus baru.",
      }),
    );
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
  });

  it("posts { confirm: true } once and pushes to Kursus Saya with the banner param", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: { cycle: 2 } }), { status: 200 }));
    renderBlock();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole("checkbox"));
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Ya, ulangi kursus" }));
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(`/api/progress/courses/${COURSE_ID}/reset`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: true }),
    });
    expect(pushMock).toHaveBeenCalledWith(`/belajar/kursus-saya?direset=${COURSE_ID}`);
  });

  it("a 409 shows the server's message inside the dialog, which stays open", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "CONFLICT", message: "Kursus ini belum selesai." } }), {
        status: 409,
      }),
    );
    renderBlock();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole("checkbox"));
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Ya, ulangi kursus" }));
    });
    expect(within(dialog).getByRole("alert").textContent).toContain("Kursus ini belum selesai.");
    expect(screen.queryByRole("dialog")).not.toBeNull();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("a network failure shows the generic message", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    renderBlock();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole("checkbox"));
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Ya, ulangi kursus" }));
    });
    expect(within(dialog).getByRole("alert").textContent).toContain("Kursus belum bisa diulang. Coba lagi.");
  });

  it("Batal closes the dialog and clears the checkbox", () => {
    renderBlock();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    const reopened = openDialog();
    expect(within(reopened).getByRole("checkbox").getAttribute("aria-checked")).toBe("false");
  });
});

describe("RestartCourse — sheet mobile (< 640)", () => {
  it("short 16a copy, and the checkbox is required here too (P1)", () => {
    smUp = false;
    renderBlock();
    const dialog = openDialog();
    expect(screen.getByRole("dialog", { name: "Ulangi kursus ini?" })).toBe(dialog);
    expect(dialog.textContent).toContain("Siklus ke-2 dimulai dari nol. Seluruh quiz terbuka lagi, nilai siklus 1 tetap tersimpan.",
    );
    expect(dialog.textContent).toContain("Nilai Akhir 90 akan digantikan nilai siklus baru.");
    const confirm = within(dialog).getByRole("button", { name: "Ya, ulangi kursus" });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole("checkbox"));
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
  });
});
