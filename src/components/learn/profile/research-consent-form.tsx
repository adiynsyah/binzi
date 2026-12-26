"use client";

// ResearchConsentForm (card S6-05 decision 6) — the /profil "Penelitian"
// box: one checkbox + save, PUT /api/user/research-consent with body
// exactly { granted }. Mirrors ProfileNameForm: in-flight guard in the
// handler, 401 keeps the session-ended copy, success banners and
// router.refresh() re-renders the server tree so the "Terakhir diubah"
// line (formatted server-side) picks up the new server time.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RESEARCH_CONSENT_LABEL } from "@/modules/user/schema";

const SESSION_ENDED_MESSAGE =
  "Sesi Anda berakhir. Muat ulang halaman untuk masuk lagi.";
const GENERIC_MESSAGE = "Terjadi kesalahan. Coba lagi.";
const SAVED_MESSAGE = "Pilihan penelitian disimpan.";

type Feedback = { tone: "success" | "error"; message: string };

export type ResearchConsentFormProps = {
  /** null = never asked (the box starts unchecked). */
  granted: boolean | null;
  /** Pre-formatted server-side (formatWibDate); null = never chosen. */
  changedAtLabel: string | null;
};

export function ResearchConsentForm({
  granted,
  changedAtLabel,
}: ResearchConsentFormProps) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [checked, setChecked] = useState(granted === true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function save(): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/user/research-consent", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ granted: checked }),
      });
      if (response.ok) {
        setFeedback({ tone: "success", message: SAVED_MESSAGE });
        router.refresh();
        return;
      }
      setFeedback({
        tone: "error",
        message:
          response.status === 401 ? SESSION_ENDED_MESSAGE : GENERIC_MESSAGE,
      });
    } catch {
      setFeedback({ tone: "error", message: GENERIC_MESSAGE });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      noValidate
    >
      {feedback ? (
        <div className="mb-4">
          <Banner tone={feedback.tone} title={feedback.message} />
        </div>
      ) : null}

      <div className="flex items-start gap-2">
        <Checkbox
          id="profil-research-consent"
          checked={checked}
          onCheckedChange={(value) => setChecked(value === true)}
          disabled={saving}
          aria-describedby="profil-research-consent-status"
        />
        <label
          htmlFor="profil-research-consent"
          className="mt-3 text-sm leading-relaxed text-text"
        >
          {RESEARCH_CONSENT_LABEL}
        </label>
      </div>
      <p
        id="profil-research-consent-status"
        className="mt-2 text-[13px] text-text-muted"
      >
        {changedAtLabel
          ? `Terakhir diubah ${changedAtLabel}`
          : "Belum pernah dipilih"}
      </p>

      <div className="mt-5">
        <Button
          type="submit"
          className="w-full sm:w-auto"
          loading={saving}
          loadingLabel="Menyimpan…"
        >
          Simpan perubahan
        </Button>
      </div>
    </form>
  );
}
