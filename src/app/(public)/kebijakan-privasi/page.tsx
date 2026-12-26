// /kebijakan-privasi (card S6-05; screens 12c, 12f, 12t). Static page —
// the copy lives in kebijakan-privasi-content.tsx, verbatim from
// docs/content/legal/kebijakan-privasi.md; indexable.
import type { Metadata } from "next";

import {
  KEBIJAKAN_PRIVASI_LEAD,
  KEBIJAKAN_PRIVASI_SECTIONS,
} from "@/components/public/legal/kebijakan-privasi-content";
import { LegalPage } from "@/components/public/legal/legal-page";
import { SITE_ORIGIN } from "@/config/legal";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — BINZI",
  description: KEBIJAKAN_PRIVASI_LEAD,
  alternates: { canonical: `${SITE_ORIGIN}/kebijakan-privasi` },
};

export default function KebijakanPrivasiPage() {
  return (
    <LegalPage
      breadcrumb="Kebijakan Privasi"
      title="Kebijakan Privasi"
      lead={KEBIJAKAN_PRIVASI_LEAD}
      sections={KEBIJAKAN_PRIVASI_SECTIONS}
    />
  );
}
