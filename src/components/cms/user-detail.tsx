/*
 * /cms/pengguna/[id] body (card S5-06 §10, screen 25b; 25t stacks it as
 * progres → nilai → akun → riwayat). Server component; the admin actions
 * are client islands from user-admin-dialogs.tsx under one provider.
 *
 * Progress & grades come from the attempt service (the participant's own
 * Nilai Saya numbers); reset is NOT rebuilt here — "Reset…" and "Lihat
 * laporan" link to the A7 pages, which hold every reset guard.
 */
import Link from "next/link";

import { CMS_HEADING_CLASS } from "@/components/cms/cms-pages";
import { ContentDocBreadcrumb } from "@/components/cms/content-doc-form";
import { Avatar } from "@/components/ui/avatar";
import { BadgeStatus } from "@/components/ui/badge-status";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatWib, formatWibActivity, formatWibDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { LearnerQuizRowDTO, LearnerRecordForStaffDTO } from "@/modules/attempt/service";
import type { PendingReportDTO } from "@/modules/recovery/service";
import { USER_ROLE_LABELS } from "@/modules/user/schema";
import type { UserDetailDTO, UserHistoryEntryDTO } from "@/modules/user/service";

import {
  ChangeRoleButton,
  UserAdminActionButtons,
  UserAdminProvider,
  UserAdminResultBanner,
} from "./user-admin-dialogs";
import { RolePill, StatusPill, userStatusKind } from "./user-badges";

const BOX = "rounded-card border border-border bg-surface p-5";
const MONO = "font-mono text-[11px] font-medium uppercase tracking-[0.08em]";
const HEADING_ID = "pengguna-detail-judul";

export type QuizRowWithReport = LearnerQuizRowDTO & {
  report: { number: number; createdAt: string } | null;
};

/** Pairs each quiz row with the OLDEST pending report of that quiz (pure;
 *  tested). A quiz without a pending report gets `report: null`. */
export function mergeQuizRowsWithReports(
  rows: readonly LearnerQuizRowDTO[],
  reports: readonly PendingReportDTO[],
): QuizRowWithReport[] {
  const byQuiz = new Map<string, PendingReportDTO>();
  for (const report of reports) {
    const known = byQuiz.get(report.quizId);
    if (known === undefined || report.createdAt < known.createdAt) {
      byQuiz.set(report.quizId, report);
    }
  }
  return rows.map((row) => {
    const report = byQuiz.get(row.quizId);
    return {
      ...row,
      report: report === undefined ? null : { number: report.number, createdAt: report.createdAt },
    };
  });
}

/** "Google · email terverifikasi" etc. (25b; "Email & Google" proposal). */
function loginLine(user: UserDetailDTO): string {
  const { password, google } = user.loginMethods;
  const method = password && google ? "Email & Google" : google ? "Google" : "Email";
  return `${method} · ${user.emailVerified ? "email terverifikasi" : "belum terverifikasi"}`;
}

const HISTORY_LABELS: Record<Exclude<UserHistoryEntryDTO["action"], "user.role_change">, string> = {
  "user.suspend": "Dinonaktifkan",
  "user.reactivate": "Diaktifkan kembali",
  "user.sessions_revoke": "Dikeluarkan dari semua perangkat",
  "attempt.reset": "Attempt quiz direset",
};

function historyLabel(entry: UserHistoryEntryDTO): string {
  if (entry.action === "user.role_change") {
    const from = entry.fromRole ? USER_ROLE_LABELS[entry.fromRole] : "—";
    const to = entry.toRole ? USER_ROLE_LABELS[entry.toRole] : "—";
    return `Peran diubah: ${from} → ${to}`;
  }
  return HISTORY_LABELS[entry.action];
}

const COURSE_BADGE = {
  PASSED: "lulus",
  COMPLETED: "selesai",
  IN_PROGRESS: "sedang-berjalan",
} as const;

function doneCell(row: QuizRowWithReport): { text: string; className?: string } {
  if (row.report !== null) {
    return {
      text: `Dilaporkan ${formatWibDate(new Date(row.report.createdAt))}`,
      className: "text-pending-tint-text",
    };
  }
  if (row.state === "done") {
    return { text: row.submittedAt === null ? "—" : formatWibDate(new Date(row.submittedAt)) };
  }
  return { text: row.state === "locked" ? "Terkunci" : "Belum dikerjakan" };
}

const LINK = "font-bold text-primary-deep underline-offset-2 hover:underline";
// Row actions of the "Nilai quiz" table stand alone in their cell — a
// 44px touch target (card A9 §3.5; were 46×17 at 360).
const ROW_ACTION = cn(
  LINK,
  "inline-flex min-h-(--height-touch-min) min-w-(--height-touch-min) items-center justify-end",
);

export function UserDetail({
  user,
  record,
  reports,
  viewerRole,
  now = new Date(),
}: {
  user: UserDetailDTO;
  record: LearnerRecordForStaffDTO;
  reports: PendingReportDTO[];
  viewerRole: "ADMIN" | "SUPER_ADMIN" | "MEMBER" | "EDITOR";
  now?: Date;
}) {
  const quizRows = mergeQuizRowsWithReports(record.quizRows, reports);
  const finishedCourses = record.courses.filter((course) => course.status !== "IN_PROGRESS").length;
  const resetHref = `/cms/reset-attempt/baru?email=${encodeURIComponent(user.email)}`;
  const reportLink =
    reports.length === 1 ? `/cms/reset-attempt/${reports[0]!.number}` : "/cms/reset-attempt";
  const via = user.loginMethods.google ? "Google" : "Email";
  const locked = user.capabilities.locked;

  return (
    <UserAdminProvider
      headingId={HEADING_ID}
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        activeSessionCount: user.activeSessionCount,
        capabilities: user.capabilities,
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        {/* A 40-character no-space name must wrap, never overflow (§14.1). */}
        <div className="min-w-0 wrap-anywhere [&_li]:min-w-0">
          <ContentDocBreadcrumb
            items={[
              { label: "Pengguna", href: "/cms/pengguna" },
              { label: user.name, href: null },
            ]}
          />
        </div>
        {locked === "SELF" ? (
          <p className="text-sm text-text-muted">
            Ini akun Anda. Ubah nama dan password lewat{" "}
            <Link href="/profil" className={LINK}>
              Profil
            </Link>
            .
          </p>
        ) : locked === "RANK" ? (
          <p className="text-sm text-text-muted">Akun Admin dan Super admin hanya bisa ditindak Super admin.</p>
        ) : (
          <UserAdminActionButtons />
        )}
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <Avatar name={user.name} size="lg" aria-hidden className="shrink-0 bg-text text-surface" />
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <h1 id={HEADING_ID} tabIndex={-1} className={cn(CMS_HEADING_CLASS, "wrap-anywhere outline-none")}>
                {user.name}
              </h1>
              <StatusPill kind={userStatusKind(user)} />
            </div>
            <p className="mt-1 wrap-anywhere text-sm text-text-muted">
              {user.email} · terdaftar {formatWibDate(new Date(user.createdAt))} via {via}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface px-4 py-2">
          <span className="text-sm font-bold text-text-muted">Peran</span>
          <RolePill role={user.role} />
          <ChangeRoleButton viewerIsSuperAdmin={viewerRole === "SUPER_ADMIN"} />
        </div>
      </div>

      <UserAdminResultBanner />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="progres-kursus" className={BOX}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="progres-kursus" className="text-[17px] font-black text-text">
                Progress kursus
              </h2>
              <p className={cn(MONO, "text-text-meta")}>
                {record.courses.length} diikuti · {finishedCourses} selesai
              </p>
            </div>
            {record.courses.length === 0 ? (
              <p className="mt-3 text-sm text-text-muted">Belum mengikuti kursus.</p>
            ) : (
              <ul className="mt-2">
                {record.courses.map((course, index) => (
                  <li key={index} className="border-b border-border-soft py-4 last:border-b-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="wrap-anywhere min-w-0 font-bold text-text">{course.title}</p>
                      {/* Card S5-07 §8: the cycle label only (16c — beside
                          the status badge, never instead of it). */}
                      <span className="flex shrink-0 flex-wrap justify-end gap-2">
                        {course.cycle > 1 ? (
                          <BadgeStatus status="siklus" cycle={course.cycle} />
                        ) : null}
                        <BadgeStatus status={COURSE_BADGE[course.status]} />
                      </span>
                    </div>
                    {course.effectiveCycle !== null ? (
                      <p className="mt-1 text-sm text-text-muted">
                        Nilai berlaku dari siklus {course.effectiveCycle}
                      </p>
                    ) : null}
                    <div className="mt-3 flex items-center gap-3">
                      <ProgressBar
                        value={course.completedLessons}
                        max={Math.max(course.lessonCount, 1)}
                        label={`Progress ${course.title}`}
                        className="min-w-0 flex-1"
                      />
                      <span className={cn(MONO, "shrink-0 text-text-meta")}>
                        {course.completedLessons}/{course.lessonCount}
                        {course.finalScore !== null ? ` · Nilai akhir ${course.finalScore}` : " materi"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="nilai-quiz" className={BOX}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="nilai-quiz" className="text-[17px] font-black text-text">
                Nilai quiz
              </h2>
              {reports.length > 0 ? (
                // Standalone link beside the h2: 44px tall (A9 sweep §5).
                <Link
                  href={reportLink}
                  className={cn(LINK, "inline-flex min-h-(--height-touch-min) items-center text-sm")}
                >
                  Laporan gangguan: {reports.length} →
                </Link>
              ) : null}
            </div>
            {quizRows.length === 0 ? (
              <p className="mt-3 text-sm text-text-muted">Belum ada quiz yang bisa ditampilkan.</p>
            ) : (
              // < 640 (owner review 2): each row becomes two lines — the full
              // label on top, "nilai · dikerjakan" + the action below — so
              // the action never hides behind a sideways scroll. ≥ 640 it
              // is the 25b table again.
              <div className="mt-3 sm:overflow-x-auto">
                <table className="block w-full sm:table sm:min-w-[480px] sm:table-fixed">
                  <caption className="sr-only">Nilai quiz {user.name}</caption>
                  <colgroup>
                    <col />
                    <col className="w-[72px]" />
                    <col className="w-[110px]" />
                    <col className="w-[92px]" />
                  </colgroup>
                  <thead className="sr-only sm:not-sr-only sm:table-header-group">
                    <tr className="border-b border-border-soft">
                      {["Quiz", "Nilai", "Dikerjakan", "Aksi"].map((heading, index) => (
                        <th
                          key={heading}
                          scope="col"
                          className={cn(MONO, "py-2 text-left text-text-subtle", index === 3 && "text-right")}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="block sm:table-row-group">
                    {quizRows.map((row) => {
                      const done = doneCell(row);
                      return (
                        <tr
                          key={row.quizId}
                          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-2 border-b border-border-soft py-3 last:border-b-0 sm:table-row sm:py-0"
                        >
                          <td className="col-span-3 wrap-anywhere pb-1 text-sm font-bold text-text sm:py-3 sm:pr-3">
                            {row.label}
                          </td>
                          <td className="font-mono text-sm text-text sm:py-3">{row.score ?? "—"}</td>
                          <td
                            className={cn(
                              "min-w-0 text-sm text-text-body before:mr-2 before:text-text-subtle before:content-['·'] sm:py-3 sm:before:content-none",
                              done.className,
                            )}
                          >
                            {done.text}
                          </td>
                          <td className="text-right text-sm sm:py-3">
                            {row.report !== null ? (
                              <Link href={`/cms/reset-attempt/${row.report.number}`} className={ROW_ACTION}>
                                Lihat laporan
                              </Link>
                            ) : row.resettable ? (
                              <Link href={resetHref} className={ROW_ACTION}>
                                Reset…
                              </Link>
                            ) : (
                              <span className="text-text-subtle">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          <section aria-labelledby="akun" className={cn(BOX, "bg-surface-2")}>
            <h2 id="akun" className={cn(MONO, "text-text-meta")}>
              Akun
            </h2>
            <dl className="mt-3">
              {[
                ["Masuk via", loginLine(user)],
                [
                  "Sesi aktif",
                  user.activeSessionCount > 0 ? `${user.activeSessionCount} perangkat` : "Tidak ada",
                ],
                [
                  "Terakhir aktif",
                  user.lastActiveAt === null ? "—" : formatWibActivity(new Date(user.lastActiveAt), now),
                ],
              ].map(([term, value]) => (
                <div
                  key={term}
                  className="grid grid-cols-[128px_minmax(0,1fr)] gap-3 border-b border-border-soft py-3 last:border-b-0"
                >
                  <dt className="text-sm text-text-muted">{term}</dt>
                  <dd className="text-sm font-bold text-text">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="riwayat-admin" className={BOX}>
            <h2 id="riwayat-admin" className={cn(MONO, "text-text-meta")}>
              Riwayat admin
            </h2>
            {user.history.length === 0 ? (
              <div className="mt-3">
                <p className="text-sm font-bold text-text">Belum ada tindakan admin</p>
                <p className="mt-1 text-sm text-text-muted">
                  Ubah peran, nonaktif, dan reset attempt akan tercatat di sini beserta alasannya.
                </p>
              </div>
            ) : (
              <ol className="mt-3">
                {user.history.map((entry, index) => (
                  <li key={index} className="border-b border-border-soft py-3 last:border-b-0">
                    <p className="text-sm font-bold text-text">{historyLabel(entry)}</p>
                    <p className={cn(MONO, "mt-1 wrap-anywhere normal-case tracking-normal text-text-meta")}>
                      {entry.actorName ?? "—"} · {formatWib(new Date(entry.createdAt))}
                    </p>
                    {entry.reason !== null ? (
                      <p className="mt-1 wrap-anywhere whitespace-pre-line text-sm text-text-body">{entry.reason}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <p className="rounded-card border border-dashed border-border-dashed p-4 text-sm text-text-muted">
            Yang <strong className="text-text">tidak</strong> ditampilkan: kata sandi, isi chat WhatsApp, dan data
            kesehatan apa pun — sistem memang tidak menyimpannya.
          </p>
        </div>
      </div>
    </UserAdminProvider>
  );
}
