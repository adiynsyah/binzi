"use client";

// CycleHistory (card S5-07 §7, screen 16b): "Riwayat siklus sebelumnya" at
// the base of a Nilai Saya course box — one row per frozen cycle snapshot,
// and "Lihat rincian" toggling that cycle's quiz scores in place (owner
// decision P4: a disclosure button with aria-expanded + aria-controls, no
// new route; the data already arrived with the page). Scores only — an old
// cycle has no review link (card "Bukan lingkup").
import { useId, useState } from "react";

import { formatWibDate } from "@/lib/datetime";
import type { GradeCycleHistoryDTO } from "@/modules/attempt/service";

const EYEBROW_CLASS =
  "font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-text-subtle";

function show(value: number | null): string {
  return value === null ? "—" : String(value);
}

function HistoryRow({
  courseTitle,
  entry,
}: {
  courseTitle: string;
  entry: GradeCycleHistoryDTO;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  return (
    <li className="border-t border-border-soft">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
        <p className="min-w-0 flex-1 text-sm text-text-muted">
          Siklus {entry.cycle} · rata quiz {show(entry.lessonAveragePercent)} · Final{" "}
          {show(entry.finalQuizScorePercent)}
        </p>
        <p className="font-mono text-sm font-medium text-text">
          <span className="sr-only">Nilai Akhir </span>
          {show(entry.finalScorePercent)}
        </p>
        <p className="hidden text-sm text-text-muted sm:block">
          {formatWibDate(new Date(entry.at))}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`Lihat rincian siklus ${entry.cycle} · ${courseTitle}`}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-11 items-center text-[13px] font-bold text-primary-deep"
        >
          Lihat rincian
        </button>
      </div>
      <div id={panelId} hidden={!open} className="pb-3">
        {entry.rows.length === 0 ? (
          <p className="text-sm text-text-muted">—</p>
        ) : (
          <ul className="flex flex-col gap-1 rounded-control bg-fill-soft px-3 py-2">
            {entry.rows.map((row) => (
              <li
                key={row.label}
                className="flex items-center justify-between gap-4 text-sm text-text"
              >
                <span className="min-w-0 wrap-anywhere">{row.label}</span>
                <span className="flex shrink-0 items-center gap-4">
                  <span className="font-mono font-medium">{row.scorePercent}</span>
                  <span className="hidden text-text-muted sm:inline">
                    {row.submittedAt === null
                      ? "—"
                      : formatWibDate(new Date(row.submittedAt))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

export function CycleHistory({
  courseTitle,
  history,
}: {
  courseTitle: string;
  history: GradeCycleHistoryDTO[];
}) {
  const headingId = useId();
  if (history.length === 0) return null;
  return (
    <section
      aria-labelledby={headingId}
      className="border-t border-border px-4 pt-3 sm:px-[22px]"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pb-2">
        <h3 id={headingId} className="text-sm font-bold text-text">
          Riwayat siklus sebelumnya
        </h3>
        <p className={EYEBROW_CLASS}>Tidak dihitung sebagai nilai berlaku</p>
      </div>
      <ul>
        {history.map((entry) => (
          <HistoryRow key={entry.cycle} courseTitle={courseTitle} entry={entry} />
        ))}
      </ul>
    </section>
  );
}
