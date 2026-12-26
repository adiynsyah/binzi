// @vitest-environment jsdom
import "../../ui/test-env";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ResearchConsentForm } from "./research-consent-form";

// Card S6-05: the /profil "Penelitian" box — initial state from the server,
// the status line, PUT body exactly { granted }, success + 401 copy.

const mockRouter = { refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
if (!("ResizeObserver" in globalThis)) {
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
}

const fetchMock = vi.fn();
const LABEL = /Boleh pakai data belajar saya, tanpa nama/;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
});

describe("ResearchConsentForm", () => {
  it("never asked → unchecked + 'Belum pernah dipilih'", () => {
    render(<ResearchConsentForm granted={null} changedAtLabel={null} />);
    expect(screen.getByRole("checkbox", { name: LABEL }).getAttribute("aria-checked")).toBe(
      "false",
    );
    expect(screen.getByText("Belum pernah dipilih")).toBeTruthy();
  });

  it("granted → checked + 'Terakhir diubah {tanggal}'", () => {
    render(<ResearchConsentForm granted changedAtLabel="4 Jan 2027" />);
    expect(screen.getByRole("checkbox", { name: LABEL }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.getByText("Terakhir diubah 4 Jan 2027")).toBeTruthy();
  });

  it("saves the toggled choice as exactly { granted } and refreshes", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    render(<ResearchConsentForm granted={false} changedAtLabel="4 Jan 2027" />);
    fireEvent.click(screen.getByRole("checkbox", { name: LABEL }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan perubahan" }));

    expect(await screen.findByText("Pilihan penelitian disimpan.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/user/research-consent",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ granted: true }),
      }),
    );
    expect(mockRouter.refresh).toHaveBeenCalled();
  });

  it("401 shows the session-ended copy and does not refresh", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    render(<ResearchConsentForm granted={null} changedAtLabel={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Simpan perubahan" }));
    expect(
      await screen.findByText("Sesi Anda berakhir. Muat ulang halaman untuk masuk lagi."),
    ).toBeTruthy();
    await waitFor(() => expect(mockRouter.refresh).not.toHaveBeenCalled());
  });
});
