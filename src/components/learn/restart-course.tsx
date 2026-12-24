"use client";

// RestartCourse (card S5-07 §4–§5, screens 7k + 16a): the "Ulangi kursus
// ini" block on a FINISHED course's progress page and its confirmation
// dialog. POST /api/progress/courses/{id}/reset with { confirm: true },
// then Kursus Saya with the success banner.
//
// - The checkbox is REQUIRED before "Ya, ulangi kursus" enables — on the
//   desktop modal AND the mobile sheet (owner decision P1: 16a draws no
//   checkbox on the sheet; deviation listed in the PR).
// - Desktop vs. sheet copy is chosen with a (min-width: 640px) media query
//   so exactly ONE checkbox/button set exists in the DOM; the Dialog
//   itself does the 560 modal / bottom sheet split, focus trap and Esc.
// - The server is the authority: the confirm literal is validated there,
//   every 404/409 message comes from the response, and a failure stays
//   INSIDE the dialog (role="alert"), never a browser alert.
import { useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";

const SM_QUERY = "(min-width: 640px)";
const SESSION_ENDED_MESSAGE =
  "Sesi Anda berakhir. Muat ulang halaman untuk masuk lagi.";
const GENERIC_MESSAGE = "Kursus belum bisa diulang. Coba lagi.";

function subscribeSm(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(SM_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function isSmUp(): boolean {
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia(SM_QUERY).matches
    : false;
}

export type RestartCourseProps = {
  courseId: string;
  courseTitle: string;
  /** The cycle that is closing (the running one). */
  cycle: number;
  lessonCount: number;
  lessonQuizCount: number;
  /** The Nilai Akhir shown now (rounded); null only with broken data. */
  finalScorePercent: number | null;
};

export function RestartCourse({
  courseId,
  courseTitle,
  cycle,
  lessonCount,
  lessonQuizCount,
  finalScorePercent,
}: RestartCourseProps) {
  const router = useRouter();
  const nextCycle = cycle + 1;
  const smUp = useSyncExternalStore(subscribeSm, isSmUp, () => false);
  const checkboxId = useId();
  const errorId = useId();
  const inFlight = useRef(false);
  const [open, setOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (!next && submitting) return; // a running request finishes first
    setOpen(next);
    if (!next) {
      setUnderstood(false);
      setErrorMessage(null);
    }
  }

  async function handleConfirm() {
    if (!understood || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/progress/courses/${courseId}/reset`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      if (response.ok) {
        router.push(`/belajar/kursus-saya?direset=${courseId}`);
        // Loading stays ON until the navigation lands (no re-tap).
        return;
      }
      if (response.status === 401) {
        setErrorMessage(SESSION_ENDED_MESSAGE);
      } else if (response.status === 404 || response.status === 409) {
        const json = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(json?.error?.message ?? GENERIC_MESSAGE);
      } else {
        setErrorMessage(GENERIC_MESSAGE);
      }
    } catch {
      setErrorMessage(GENERIC_MESSAGE);
    }
    setSubmitting(false);
    inFlight.current = false;
  }

  const scoreText = finalScorePercent === null ? null : String(finalScorePercent);

  const checkboxRow = (
    <div className="mt-4 flex items-start gap-1">
      <Checkbox
        id={checkboxId}
        checked={understood}
        onCheckedChange={(value) => setUnderstood(value === true)}
        disabled={submitting}
        className="-ml-3 -mt-2.5"
      />
      <label htmlFor={checkboxId} className="text-sm text-text">
        Saya mengerti nilai yang tampil akan digantikan siklus baru.
      </label>
    </div>
  );

  const errorRegion = (
    <p
      role="alert"
      id={errorId}
      className={errorMessage === null ? undefined : "mt-3 text-sm text-danger"}
    >
      {errorMessage}
    </p>
  );

  const confirmButton = (
    <Button
      variant="primary"
      onClick={handleConfirm}
      disabled={!understood}
      loading={submitting}
      loadingLabel="Mengulang…"
      aria-describedby={errorMessage === null ? undefined : errorId}
      className="w-full sm:flex-1"
    >
      Ya, ulangi kursus
    </Button>
  );

  const cancelButton = (
    <DialogClose asChild>
      <Button variant="secondary" disabled={submitting} className="w-full sm:flex-1">
        Batal
      </Button>
    </DialogClose>
  );

  return (
    <section
      aria-labelledby={`${checkboxId}-heading`}
      className="rounded-card border border-border bg-surface p-5"
    >
      <h2 id={`${checkboxId}-heading`} className="text-sm font-bold text-text">
        Ulangi kursus ini
      </h2>
      <p className="mt-2 text-sm text-text-muted">
        Progress materi kembali ke nol dan semua quiz terbuka lagi — masing-masing
        tetap satu kesempatan.
      </p>
      <p className="mt-3 rounded-control border border-border bg-surface-2 p-4 text-sm text-text">
        Nilai siklus {cycle} tetap tersimpan di Nilai Saya sebagai riwayat.
        Nilai Akhir yang tampil akan diganti nilai siklus ke-{nextCycle}.
      </p>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button variant="secondary" className="mt-4 w-full">
            Ulangi kursus
          </Button>
        </DialogTrigger>
        {smUp ? (
          <DialogContent title={`Ulangi “${courseTitle}”?`}>
            <p className="mt-2 text-text-muted">
              Anda akan memulai{" "}
              <strong className="font-bold text-text">siklus ke-{nextCycle}</strong>{" "}
              dari awal. Ini yang terjadi:
            </p>
            <ol className="mt-4 flex flex-col gap-3 text-text">
              {[
                <>
                  Progress {lessonCount} materi kembali ke nol — video diputar ulang
                  dari awal.
                </>,
                <>
                  <strong className="font-bold">Seluruh quiz terbuka kembali</strong>{" "}
                  — {lessonQuizCount} quiz materi dan Final Quiz, masing-masing tetap
                  satu kesempatan.
                </>,
                <>
                  Nilai siklus {cycle}{" "}
                  <strong className="font-bold">tidak hilang</strong> — tetap dapat
                  dilihat di Nilai Saya sebagai riwayat.
                </>,
              ].map((item, index) => (
                <li key={index} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-fill font-mono text-xs font-medium text-text-muted"
                  >
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex gap-3 rounded-card border border-danger-tint-line bg-danger-tint p-4 text-sm text-danger-tint-text">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                Nilai Akhir yang tampil akan diganti nilai siklus ke-{nextCycle}
                {scoreText === null ? (
                  "."
                ) : (
                  <>
                    {" "}— termasuk bila nilainya lebih rendah dari{" "}
                    <strong className="font-bold">{scoreText}</strong>.
                  </>
                )}
              </span>
            </p>
            {checkboxRow}
            {errorRegion}
            <div className="mt-4 flex gap-3">
              {cancelButton}
              {confirmButton}
            </div>
          </DialogContent>
        ) : (
          <DialogContent title="Ulangi kursus ini?">
            <p className="mt-2 text-text-muted">
              Siklus ke-{nextCycle} dimulai dari nol. Seluruh quiz terbuka lagi,
              nilai siklus {cycle} tetap tersimpan.
            </p>
            <p className="mt-4 rounded-card border border-danger-tint-line bg-danger-tint p-4 text-sm text-danger-tint-text">
              {scoreText === null
                ? "Nilai Akhir akan digantikan nilai siklus baru."
                : `Nilai Akhir ${scoreText} akan digantikan nilai siklus baru.`}
            </p>
            {checkboxRow}
            {errorRegion}
            <div className="mt-4 flex flex-col gap-3">
              {confirmButton}
              {cancelButton}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
