// @vitest-environment jsdom
import "../ui/test-env";

import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LearnerRecordForStaffDTO } from "@/modules/attempt/service";
import type { PendingReportDTO } from "@/modules/recovery/service";
import type { UserDetailDTO } from "@/modules/user/service";

import { UserDetail, mergeQuizRowsWithReports } from "./user-detail";

// Card S5-06 §10 (25b): actions per capabilities (isSelf, RANK, lock for
// ADMIN), course progress, the quiz table with "Dilaporkan", "Lihat
// laporan", "Reset…" (exact href), "Terkunci", and the admin history.

const mockRouter = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));
// ContentDocBreadcrumb lives in content-doc-form.tsx, which imports the
// TipTap editor (+ a CSS module) — stubbed, as in content-doc-form.test.
vi.mock("./rich-text-editor", () => ({ RichTextEditor: () => null }));

beforeEach(() => vi.clearAllMocks());

const NOW = new Date("2026-11-30T03:00:00Z");

function user(overrides: Partial<UserDetailDTO> = {}): UserDetailDTO {
  return {
    id: "u-rina",
    name: "Rina Netral",
    email: "rina+uji@example.com",
    emailVerified: true,
    role: "MEMBER",
    status: "ACTIVE",
    createdAt: "2026-08-02T03:00:00.000Z",
    lastActiveAt: "2026-11-30T01:12:00.000Z",
    loginMethods: { password: false, google: true },
    activeSessionCount: 2,
    courseCount: 2,
    completedCount: 1,
    isSelf: false,
    capabilities: { changeRole: false, suspend: true, reactivate: false, revokeSessions: true, locked: null },
    history: [],
    ...overrides,
  };
}

const record: LearnerRecordForStaffDTO = {
  courses: [
    { title: "Kursus Satu", status: "PASSED", lessonCount: 2, completedLessons: 2, finalScore: 86, cycle: 1, effectiveCycle: null },
    { title: "Kursus Dua", status: "IN_PROGRESS", lessonCount: 3, completedLessons: 1, finalScore: null, cycle: 1, effectiveCycle: null },
  ],
  quizRows: [
    { quizId: "q1", kind: "LESSON", label: "Kursus Dua · Materi 1", score: 33, submittedAt: "2026-09-14T03:00:00.000Z", state: "done", resettable: true },
    { quizId: "q2", kind: "LESSON", label: "Kursus Dua · Materi 2", score: 100, submittedAt: "2026-09-15T03:00:00.000Z", state: "done", resettable: true },
    { quizId: "q3", kind: "LESSON", label: "Kursus Dua · Materi 3", score: null, submittedAt: null, state: "not-started", resettable: false },
    { quizId: "q4", kind: "FINAL", label: "Final Quiz · Kursus Dua", score: null, submittedAt: null, state: "locked", resettable: false },
  ],
};

const reports: PendingReportDTO[] = [{ number: 2291, quizId: "q1", createdAt: "2026-09-19T03:00:00.000Z" }];

function renderDetail(
  overrides: Partial<UserDetailDTO> = {},
  viewerRole: "ADMIN" | "SUPER_ADMIN" = "ADMIN",
  extra: { reports?: PendingReportDTO[]; record?: LearnerRecordForStaffDTO } = {},
) {
  return render(
    <UserDetail
      user={user(overrides)}
      record={extra.record ?? record}
      reports={extra.reports ?? reports}
      viewerRole={viewerRole}
      now={NOW}
    />,
  );
}

describe("UserDetail — actions", () => {
  it("ADMIN on a MEMBER with sessions: Keluarkan + Nonaktifkan, role locked 'Hanya Super admin', no Ubah peran", () => {
    renderDetail();
    expect(screen.getByRole("button", { name: "Keluarkan dari semua perangkat" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Nonaktifkan" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aktifkan kembali" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ubah peran" })).toBeNull();
    expect(screen.getByText("Hanya Super admin")).toBeTruthy();
  });

  it("no live session → no Keluarkan; SUSPENDED → Aktifkan kembali only", () => {
    const { unmount } = renderDetail({
      activeSessionCount: 0,
      capabilities: { changeRole: false, suspend: true, reactivate: false, revokeSessions: false, locked: null },
    });
    expect(screen.queryByRole("button", { name: "Keluarkan dari semua perangkat" })).toBeNull();
    unmount();
    renderDetail({
      status: "SUSPENDED",
      activeSessionCount: 0,
      capabilities: { changeRole: false, suspend: false, reactivate: true, revokeSessions: false, locked: null },
    });
    expect(screen.getByRole("button", { name: "Aktifkan kembali" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nonaktifkan" })).toBeNull();
    expect(screen.getAllByText("Nonaktif").length).toBeGreaterThan(0);
  });

  it("SUPER_ADMIN: 'Ubah peran' in the Peran box, no lock", () => {
    renderDetail({ capabilities: { changeRole: true, suspend: true, reactivate: false, revokeSessions: true, locked: null } }, "SUPER_ADMIN");
    expect(screen.getByRole("button", { name: "Ubah peran" })).toBeTruthy();
    expect(screen.queryByText("Hanya Super admin")).toBeNull();
  });

  it("own account: no action buttons, the Profil line instead", () => {
    renderDetail(
      { isSelf: true, capabilities: { changeRole: false, suspend: false, reactivate: false, revokeSessions: false, locked: "SELF" } },
      "SUPER_ADMIN",
    );
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText(/Ini akun Anda\. Ubah nama dan password lewat/).textContent).toBe(
      "Ini akun Anda. Ubah nama dan password lewat Profil.",
    );
    expect(screen.getByRole("link", { name: "Profil" }).getAttribute("href")).toBe("/profil");
  });

  it("RANK: no action buttons, the rank sentence, lock for the ADMIN viewer", () => {
    renderDetail({
      role: "ADMIN",
      capabilities: { changeRole: false, suspend: false, reactivate: false, revokeSessions: false, locked: "RANK" },
    });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText("Akun Admin dan Super admin hanya bisa ditindak Super admin.")).toBeTruthy();
    expect(screen.getByText("Hanya Super admin")).toBeTruthy();
  });
});

describe("UserDetail — content", () => {
  it("head: breadcrumb, h1, status, meta line; no design annotation anywhere", () => {
    renderDetail();
    const crumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumb).getByRole("link", { name: "Pengguna" }).getAttribute("href")).toBe("/cms/pengguna");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Rina Netral");
    expect(screen.getByText("rina+uji@example.com · terdaftar 2 Agu 2026 via Google")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/§|\([A-Z]{1,4}-[0-9]+\)|turn 26|Email pengingat|Audit log →/);
  });

  it("course progress: count line, badges, bars, Nilai akhir only when finished", () => {
    renderDetail();
    const section = screen.getByRole("region", { name: "Progress kursus" });
    expect(within(section).getByText("2 diikuti · 1 selesai")).toBeTruthy();
    expect(within(section).getByText("Lulus")).toBeTruthy();
    expect(within(section).getByText("2/2 · Nilai akhir 86")).toBeTruthy();
    expect(within(section).getByText("1/3 materi")).toBeTruthy();
    expect(within(section).getAllByRole("progressbar")).toHaveLength(2);
  });

  it("empty progress and empty quiz table copy", () => {
    renderDetail({}, "ADMIN", { record: { courses: [], quizRows: [] }, reports: [] });
    expect(screen.getByText("Belum mengikuti kursus.")).toBeTruthy();
    expect(screen.getByText("Belum ada quiz yang bisa ditampilkan.")).toBeTruthy();
    expect(screen.queryByText(/Laporan gangguan/)).toBeNull();
  });

  it("quiz table: Dilaporkan + Lihat laporan, Reset… with the exact href, Belum dikerjakan, Terkunci", () => {
    renderDetail();
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);
    const text = (index: number) => within(rows[index]!).getAllByRole("cell").map((cell) => cell.textContent);
    expect(text(0)).toEqual(["Kursus Dua · Materi 1", "33", "Dilaporkan 19 Sep 2026", "Lihat laporan"]);
    expect(text(1)).toEqual(["Kursus Dua · Materi 2", "100", "15 Sep 2026", "Reset…"]);
    expect(text(2)).toEqual(["Kursus Dua · Materi 3", "—", "Belum dikerjakan", "—"]);
    expect(text(3)).toEqual(["Final Quiz · Kursus Dua", "—", "Terkunci", "—"]);
    expect(within(rows[0]!).getByRole("link", { name: "Lihat laporan" }).getAttribute("href")).toBe(
      "/cms/reset-attempt/2291",
    );
    expect(within(rows[1]!).getByRole("link", { name: "Reset…" }).getAttribute("href")).toBe(
      "/cms/reset-attempt/baru?email=rina%2Buji%40example.com",
    );
  });

  it("'Laporan gangguan: n →' points at the report when n = 1, at the queue when n > 1", () => {
    const { unmount } = renderDetail();
    expect(screen.getByRole("link", { name: "Laporan gangguan: 1 →" }).getAttribute("href")).toBe(
      "/cms/reset-attempt/2291",
    );
    unmount();
    renderDetail({}, "ADMIN", {
      reports: [...reports, { number: 2300, quizId: "q2", createdAt: "2026-09-20T03:00:00.000Z" }],
    });
    expect(screen.getByRole("link", { name: "Laporan gangguan: 2 →" }).getAttribute("href")).toBe(
      "/cms/reset-attempt",
    );
  });

  it("account box and admin history: empty, then filled with labels, actor · time, reason", () => {
    const { unmount } = renderDetail();
    const account = screen.getByRole("region", { name: "Akun" });
    expect(within(account).getByText("Google · email terverifikasi")).toBeTruthy();
    expect(within(account).getByText("2 perangkat")).toBeTruthy();
    expect(within(account).getByText("Hari ini 08.12")).toBeTruthy();
    expect(screen.getByText("Belum ada tindakan admin")).toBeTruthy();
    unmount();

    renderDetail({
      activeSessionCount: 0,
      loginMethods: { password: true, google: true },
      emailVerified: false,
      history: [
        { action: "user.role_change", actorName: "Super Netral", createdAt: "2026-11-29T03:00:00.000Z", reason: "Ahli gizi kedua.", fromRole: "MEMBER", toRole: "EDITOR" },
        { action: "attempt.reset", actorName: null, createdAt: "2026-11-28T03:00:00.000Z", reason: "Baris satu\nBaris dua", fromRole: null, toRole: null },
        { action: "user.sessions_revoke", actorName: "Admin Netral", createdAt: "2026-11-27T03:00:00.000Z", reason: null, fromRole: null, toRole: null },
      ],
    });
    const box = screen.getByRole("region", { name: "Akun" });
    expect(within(box).getByText("Email & Google · belum terverifikasi")).toBeTruthy();
    expect(within(box).getByText("Tidak ada")).toBeTruthy();
    const history = screen.getByRole("region", { name: "Riwayat admin" });
    const items = within(history).getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual([
      "Peran diubah: Member → Ahli giziSuper Netral · 29 Nov 2026 10.00 WIBAhli gizi kedua.",
      "Attempt quiz direset— · 28 Nov 2026 10.00 WIBBaris satu\nBaris dua",
      "Dikeluarkan dari semua perangkatAdmin Netral · 27 Nov 2026 10.00 WIB",
    ]);
  });
});

describe("mergeQuizRowsWithReports", () => {
  it("attaches the oldest pending report per quiz; others get null", () => {
    const merged = mergeQuizRowsWithReports(record.quizRows, [
      { number: 9, quizId: "q2", createdAt: "2026-09-21T00:00:00.000Z" },
      { number: 7, quizId: "q2", createdAt: "2026-09-20T00:00:00.000Z" },
      { number: 5, quizId: "tidak-ada", createdAt: "2026-09-01T00:00:00.000Z" },
    ]);
    expect(merged.map((row) => row.report)).toEqual([
      null,
      { number: 7, createdAt: "2026-09-20T00:00:00.000Z" },
      null,
      null,
    ]);
    expect(merged).toHaveLength(4);
  });
});

describe("UserDetail — siklus (card S5-07 §8)", () => {
  it("label 'Siklus ke-N' beside the status, and where the valid grade comes from", () => {
    renderDetail({}, "ADMIN", {
      record: {
        ...record,
        courses: [
          { title: "Kursus Ulang", status: "COMPLETED", lessonCount: 2, completedLessons: 0, finalScore: 58, cycle: 2, effectiveCycle: 1 },
        ],
      },
    });
    const section = screen.getByRole("region", { name: "Progress kursus" });
    expect(within(section).getByText("Siklus ke-2")).toBeTruthy();
    expect(within(section).getByText("Nilai berlaku dari siklus 1")).toBeTruthy();
  });

  it("no label for a cycle-1 course", () => {
    renderDetail();
    const section = screen.getByRole("region", { name: "Progress kursus" });
    expect(within(section).queryByText(/Siklus ke-/)).toBeNull();
  });
});
