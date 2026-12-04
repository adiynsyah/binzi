// @vitest-environment jsdom
import "@/components/ui/test-env";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Stub the illustration's CSS Module (Tailwind PostCSS config is
// unresolvable in the test runtime — same reason as skeleton.test.tsx).
vi.mock("../hero-illustration/hero-illustration.module.css", () => ({
  default: new Proxy(
    {},
    {
      get: (_target, prop) => (typeof prop === "string" ? prop : undefined),
    },
  ),
}));

import { PUBLIC_HREFS } from "@/components/shared/nav-items";

import { AHLI_GIZI } from "./beranda-content";
import { Hero } from "./hero";

// Card S6-01 §8: CTA hrefs, the highlighted "benar", and the reviewer row
// sourced from beranda-content.ts.
describe("Hero", () => {
  it("links the primary CTA to /daftar and the secondary to /artikel", () => {
    render(<Hero />);
    expect(
      screen.getByRole("link", { name: "Mulai Belajar Gratis" }).getAttribute("href"),
    ).toBe(PUBLIC_HREFS.daftar);
    expect(
      screen.getByRole("link", { name: "Baca Artikel" }).getAttribute("href"),
    ).toBe(PUBLIC_HREFS.artikel);
  });

  it("highlights the word benar with the tint background and deep text", () => {
    render(<Hero />);
    const highlight = screen.getByText("benar");
    expect(highlight.className).toContain("bg-primary-tint");
    expect(highlight.className).toContain("text-primary-deep");
  });

  it("renders the reviewer row from beranda-content.ts", () => {
    render(<Hero />);
    expect(screen.getByText(AHLI_GIZI.nama).tagName).toBe("STRONG");
    // The credential line is a text node inside the same <p> as the
    // name, so match the paragraph and read its full text.
    const reviewer = screen.getByText(
      (_, element) =>
        element?.tagName === "P" &&
        element.textContent?.includes(AHLI_GIZI.nama) === true,
    );
    expect(reviewer.textContent).toContain(AHLI_GIZI.kredensial);
    // The photo is decorative: the name is spelled out next to it.
    expect(screen.getByAltText("")).toBeTruthy();
  });

  // Owner decision 4 Dec: no STR claim anywhere on the beranda while `str`
  // is null — name and credential stay.
  it("renders no STR text while str is null", () => {
    const { container } = render(<Hero />);
    expect(AHLI_GIZI.str).toBeNull();
    expect(container.textContent).not.toMatch(/STR/);
    expect(container.textContent).not.toContain("1234 5678");
  });

  it("has no stats row (counts were not guaranteed true)", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("ul")).toBeNull();
    expect(container.textContent).not.toMatch(/kursus terkurasi|kategori artikel|soal per materi/);
  });
});
