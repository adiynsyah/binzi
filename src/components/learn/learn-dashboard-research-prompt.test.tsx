// @vitest-environment jsdom
import "../ui/test-env";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LearnDashboardResearchPrompt } from "./learn-dashboard-research-prompt";

// Card S6-05: the one-time /belajar question — final copy, both buttons
// look the same (owner review of PR 189) and send exactly { granted },
// success refreshes the server tree (which then stops rendering the card),
// failure stays visible.

const mockRouter = { refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));

const fetchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LearnDashboardResearchPrompt", () => {
  it("renders the final copy and the privacy link", () => {
    render(<LearnDashboardResearchPrompt />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Bantu penelitian gizi BINZI?" }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Kami ingin memakai data belajar Anda, tanpa nama, untuk menilai seberapa efektif materi kami. Tidak wajib, dan bisa diubah kapan saja di Profil.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Baca Kebijakan Privasi" }).getAttribute("href"),
    ).toBe("/kebijakan-privasi");
  });

  it("gives both answers the same visual weight (no nudge)", () => {
    render(<LearnDashboardResearchPrompt />);
    const yes = screen.getByRole("button", { name: "Ya, boleh" });
    const no = screen.getByRole("button", { name: "Tidak" });
    expect(yes.className).toBe(no.className);
    // The secondary style, not the primary fill.
    expect(yes.className).toContain("bg-surface");
    expect(yes.className).not.toContain("bg-primary-deep");
  });

  it.each([
    ["Ya, boleh", true],
    ["Tidak", false],
  ])("'%s' sends { granted: %s } and refreshes", async (label, granted) => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    render(<LearnDashboardResearchPrompt />);
    fireEvent.click(screen.getByRole("button", { name: label }));
    await vi.waitFor(() => expect(mockRouter.refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/user/research-consent",
      expect.objectContaining({ method: "PUT", body: JSON.stringify({ granted }) }),
    );
  });

  it("a failed save stays visible and does not refresh", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
    render(<LearnDashboardResearchPrompt />);
    fireEvent.click(screen.getByRole("button", { name: "Tidak" }));
    expect(await screen.findByText("Terjadi kesalahan. Coba lagi.")).toBeTruthy();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });
});
