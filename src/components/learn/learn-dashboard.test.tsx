// @vitest-environment jsdom
import "../ui/test-env";

import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { CoverBlock, LearnDashboard } from "./learn-dashboard";
import type {
  EnrolledCourseDTO,
  LearnerCourseDTO,
  LearnerDashboardDTO,
} from "@/modules/progress/service";

// The dashboard renders next/link and StartCourseButton (useRouter) —
// plain anchors and a stub router carry the same href / aria contract for
// these tests, no app router needed.
vi.mock("next/link", () => ({
  default: ({ children, ...props }: ComponentProps<"a">) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

// Card S5-01 §3, component "Selesai jika": states A/B/C/D, the
// aria-describedby wiring of every action, and the no-summary / no-minutes
// fallbacks. Pure render — the dashboard DTO is built by hand.

function availableCourse(
  id: string,
  overrides: Partial<LearnerCourseDTO> = {},
): LearnerCourseDTO {
  return {
    id,
    slug: `kursus-${id}`,
    title: `Kursus ${id}`,
    levelLabel: "Pemula",
    summary: "Ringkasan singkat",
    estimatedMinutes: 28,
    lessonCount: 6,
    startHref: `/belajar/kursus-${id}/materi-pertama`,
    cover: null,
    ...overrides,
  };
}

function enrolledCourse(
  id: string,
  overrides: Partial<EnrolledCourseDTO> = {},
): EnrolledCourseDTO {
  return {
    id,
    slug: `kursus-${id}`,
    title: `Kursus ${id}`,
    levelLabel: "Pemula",
    lessonCount: 8,
    completedLessonCount: 4,
    badge: "sedang-berjalan",
    action: { kind: "lanjutkan", href: `/belajar/kursus-${id}/materi-4` },
    cover: null,
    ...overrides,
  };
}

describe("LearnDashboard — state A (new participant)", () => {
  const dashboard: LearnerDashboardDTO = {
    enrolled: [],
    available: [
      availableCourse("a1"),
      availableCourse("a2"),
      availableCourse("a3"),
    ],
  };

  it("greets without 'kembali' and features available[0] only", () => {
    render(<LearnDashboard firstName="Dimas" dashboard={dashboard} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Selamat datang, Dimas" }),
    ).toBeTruthy();
    const featured = screen.getByRole("article", { name: "Kursus a1" });
    expect(
      within(featured).getByRole("button", { name: "Mulai materi 1" }),
    ).toBeTruthy();

    const lainnya = screen.getByRole("region", { name: "Kursus lainnya" });
    expect(within(lainnya).getByRole("article", { name: "Kursus a2" })).toBeTruthy();
    expect(within(lainnya).getByRole("article", { name: "Kursus a3" })).toBeTruthy();
    // Card §3.D: the featured course never repeats in "Kursus lainnya".
    expect(
      within(lainnya).queryByRole("article", { name: "Kursus a1" }),
    ).toBeNull();
  });

  it("renders the 28a copy blocks: intro, eyebrow, Cara belajar, empty scores", () => {
    render(<LearnDashboard firstName="Dimas" dashboard={dashboard} />);

    expect(screen.getByText(/Belum ada kursus yang Anda ikuti/)).toBeTruthy();
    expect(screen.getAllByText("MULAI DARI SINI").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "Cara belajar di BINZI" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Nilai Saya masih kosong" }),
    ).toBeTruthy();
  });

  it("shows only '{n} MATERI' when estimatedMinutes is null, and level alone without a summary", () => {
    render(
      <LearnDashboard
        firstName="Dimas"
        dashboard={{
          enrolled: [],
          available: [
            availableCourse("solo", {
              summary: null,
              estimatedMinutes: null,
              lessonCount: 6,
            }),
          ],
        }}
      />,
    );
    // Featured meta omits the minutes segment entirely.
    expect(screen.getByText("6 MATERI")).toBeTruthy();
    expect(screen.queryByText(/MENIT/)).toBeNull();
    // Summary row degrades to the level label alone.
    expect(screen.getByText("Pemula")).toBeTruthy();
    expect(screen.queryByText(/Pemula ·/)).toBeNull();
    // Single course → no "Kursus lainnya" section at all.
    expect(screen.queryByRole("region", { name: "Kursus lainnya" })).toBeNull();
  });
});

describe("LearnDashboard — state B (returning participant)", () => {
  const dashboard: LearnerDashboardDTO = {
    enrolled: [
      enrolledCourse("b1"),
      enrolledCourse("b2", {
        badge: "belum-dimulai",
        completedLessonCount: 0,
        action: { kind: "mulai", href: "/belajar/kursus-b2/materi-pertama" },
      }),
    ],
    available: [availableCourse("a1")],
  };

  it("greets with 'kembali' and lists 'Kursus saya' rows", () => {
    render(<LearnDashboard firstName="Rina" dashboard={dashboard} />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Selamat datang kembali, Rina",
      }),
    ).toBeTruthy();
    const section = screen.getByRole("region", { name: "Kursus saya" });
    const row1 = within(section).getByRole("article", { name: "Kursus b1" });
    const row2 = within(section).getByRole("article", { name: "Kursus b2" });

    expect(within(row1).getByText("Sedang berjalan")).toBeTruthy();
    expect(within(row1).getByText("4/8 MATERI")).toBeTruthy();
    const lanjutkan = within(row1).getByRole("link", { name: "Lanjutkan" });
    expect(lanjutkan.getAttribute("href")).toBe("/belajar/kursus-b1/materi-4");

    expect(within(row2).getByText("Belum dimulai")).toBeTruthy();
    expect(within(row2).getByText("0/8 MATERI")).toBeTruthy();
    const mulai = within(row2).getByRole("link", { name: "Mulai materi 1" });
    expect(mulai.getAttribute("href")).toBe("/belajar/kursus-b2/materi-pertama");
  });

  it("state D: an enrolled course never appears in 'Kursus lainnya'", () => {
    render(<LearnDashboard firstName="Rina" dashboard={dashboard} />);
    const lainnya = screen.getByRole("region", { name: "Kursus lainnya" });
    expect(within(lainnya).getByRole("article", { name: "Kursus a1" })).toBeTruthy();
    expect(
      within(lainnya).queryByRole("article", { name: "Kursus b1" }),
    ).toBeNull();
  });
});

describe("LearnDashboard — state C (nothing yet)", () => {
  it("shows the EmptyState with both ways out", () => {
    render(
      <LearnDashboard firstName="" dashboard={{ enrolled: [], available: [] }} />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Selamat datang" }),
    ).toBeTruthy();
    expect(screen.getByText("KURSUS · BELUM ADA")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Belum ada kursus yang terbit" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Kursus pertama sedang disiapkan ahli gizi."),
    ).toBeTruthy();
    const tanya = screen.getByRole("link", { name: "Tanya Ahli Gizi" });
    expect(tanya.getAttribute("href")).toBe("/#tanya-ahli-gizi");
    const beranda = screen.getByRole("link", { name: "Kembali ke Beranda" });
    expect(beranda.getAttribute("href")).toBe("/");
    // State C is not state A's "first day": the 28a empty-stats box is for
    // a participant with something to start, and the whole right column is
    // empty here.
    expect(
      screen.queryByRole("heading", { name: "Nilai Saya masih kosong" }),
    ).toBeNull();
  });
});

describe("aria-describedby wiring", () => {
  it("every action points at the title id of its own article", () => {
    render(
      <LearnDashboard
        firstName="Rina"
        dashboard={{
          enrolled: [enrolledCourse("b1")],
          available: [availableCourse("a1"), availableCourse("a2")],
        }}
      />,
    );

    const featured = screen.getByRole("article", { name: "Kursus a1" });
    const featuredTitle = within(featured).getByRole("heading", {
      name: "Kursus a1",
    });
    const featuredButton = within(featured).getByRole("button", {
      name: "Mulai materi 1",
    });
    expect(featuredButton.getAttribute("aria-describedby")).toBe(
      featuredTitle.id,
    );

    const lainnya = screen.getByRole("region", { name: "Kursus lainnya" });
    const otherRow = within(lainnya).getByRole("article", { name: "Kursus a2" });
    const otherTitle = within(otherRow).getByRole("heading", {
      name: "Kursus a2",
    });
    const otherButton = within(otherRow).getByRole("button", {
      name: "Mulai materi 1",
    });
    expect(otherButton.getAttribute("aria-describedby")).toBe(otherTitle.id);

    const mine = screen.getByRole("region", { name: "Kursus saya" });
    const myRow = within(mine).getByRole("article", { name: "Kursus b1" });
    const myTitle = within(myRow).getByRole("heading", { name: "Kursus b1" });
    const myLink = within(myRow).getByRole("link", { name: "Lanjutkan" });
    expect(myLink.getAttribute("aria-describedby")).toBe(myTitle.id);
  });
});

describe("CoverBlock (card S1-06)", () => {
  const cover = { id: "0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e", width: 160, height: 90 };

  it("null → the placeholder exactly as before: aria-hidden gradient, no image", () => {
    const { container } = render(<CoverBlock className="h-10" />);
    const box = container.firstElementChild as HTMLElement;
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(box.getAttribute("style")).toContain("var(--video-bg)");
    expect(container.querySelector("img")).toBeNull();
  });

  it("a list thumbnail: image with alt \"\" inside an aria-hidden box, object-cover", () => {
    const { container } = render(<CoverBlock cover={cover} className="h-10" />);
    const box = container.firstElementChild as HTMLElement;
    expect(box.getAttribute("aria-hidden")).toBe("true");
    const img = container.querySelector("img")!;
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("src")).toBe(`/media/${cover.id}`);
    expect(img.className).toContain("object-cover");
  });

  it("an alt makes it a real image (detail page)", () => {
    render(<CoverBlock cover={cover} alt="Alt sampul" />);
    expect(screen.getByRole("img", { name: "Alt sampul" })).toBeTruthy();
  });

  it("dashboard cards render the course cover", () => {
    render(
      <LearnDashboard
        firstName="Dimas"
        dashboard={{
          enrolled: [],
          available: [availableCourse("a1", { cover: { ...cover, alt: "x" } })],
        }}
      />,
    );
    expect(document.querySelector(`img[src="/media/${cover.id}"]`)).toBeTruthy();
  });
});

describe("LearnDashboard — research question (S6-05)", () => {
  const dashboard: LearnerDashboardDTO = {
    enrolled: [],
    available: [availableCourse("r1")],
  };

  it("renders the question only when the page asks for it", () => {
    const { rerender } = render(
      <LearnDashboard firstName="Dimas" dashboard={dashboard} askResearchConsent />,
    );
    expect(
      screen.getByRole("heading", { name: "Bantu penelitian gizi BINZI?" }),
    ).toBeTruthy();

    rerender(<LearnDashboard firstName="Dimas" dashboard={dashboard} />);
    expect(
      screen.queryByRole("heading", { name: "Bantu penelitian gizi BINZI?" }),
    ).toBeNull();
  });
});
