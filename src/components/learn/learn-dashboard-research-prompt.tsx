"use client";

// The one-time research question on /belajar (card S6-05 decision 5). The
// SERVER decides whether it renders (research consent still null — see
// the dashboard page); this component only sends the choice. After a
// successful PUT, router.refresh() re-renders the server tree, which no
// longer renders the card: hiding it is the server's read, never local
// state. It blocks nothing and never asks again once a choice exists.
// Both answers share the SAME secondary style (owner review of PR 189):
// consent must not be nudged toward either choice.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";

const HEADING_ID = "penelitian-prompt-heading";
const SESSION_ENDED_MESSAGE =
  "Sesi Anda berakhir. Muat ulang halaman untuk masuk lagi.";
const GENERIC_MESSAGE = "Terjadi kesalahan. Coba lagi.";

export function LearnDashboardResearchPrompt() {
  const router = useRouter();
  // In-flight guard in the handler, not just `disabled` (7 Nov lesson 6).
  const inFlight = useRef(false);
  const [pending, setPending] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(granted: boolean): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(granted);
    // Fresh attempt: a new failure remounts role="alert".
    setError(null);
    try {
      const response = await fetch("/api/user/research-consent", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ granted }),
      });
      if (response.ok) {
        router.refresh();
        return;
      }
      setError(
        response.status === 401 ? SESSION_ENDED_MESSAGE : GENERIC_MESSAGE,
      );
    } catch {
      setError(GENERIC_MESSAGE);
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  const busy = pending !== null;

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="mt-6 rounded-card border border-border bg-surface-2 p-4 sm:p-5"
    >
      <h2 id={HEADING_ID} className="text-base font-bold text-text">
        Bantu penelitian gizi BINZI?
      </h2>
      <p className="mt-1 max-w-(--width-measure) text-sm text-text-muted">
        Kami ingin memakai data belajar Anda, tanpa nama, untuk menilai seberapa
        efektif materi kami. Tidak wajib, dan bisa diubah kapan saja di Profil.
      </p>

      {error ? (
        <div className="mt-3">
          <Banner tone="error" title={error} />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="md"
          variant="secondary"
          loading={pending === true}
          loadingLabel="Menyimpan…"
          disabled={busy}
          onClick={() => void choose(true)}
        >
          Ya, boleh
        </Button>
        <Button
          type="button"
          size="md"
          variant="secondary"
          loading={pending === false}
          loadingLabel="Menyimpan…"
          disabled={busy}
          onClick={() => void choose(false)}
        >
          Tidak
        </Button>
        <Link
          href="/kebijakan-privasi"
          className="inline-flex min-h-11 items-center text-sm font-bold text-primary-deep underline underline-offset-2 transition-colors duration-200 ease-out hover:text-primary-deeper"
        >
          Baca Kebijakan Privasi
        </Link>
      </div>
    </section>
  );
}
