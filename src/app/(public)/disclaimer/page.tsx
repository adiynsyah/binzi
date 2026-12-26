// /disclaimer (card S6-05; screens 12e, 12f, 12t). Static page — the copy
// lives in disclaimer-content.tsx, verbatim from
// docs/content/legal/disclaimer.md, with the emergency box under the lead
// (12e); indexable.
import type { Metadata } from "next";

import {
  DISCLAIMER_LEAD,
  DISCLAIMER_SECTIONS,
  DisclaimerEmergencyNotice,
} from "@/components/public/legal/disclaimer-content";
import { LegalPage } from "@/components/public/legal/legal-page";
import { SITE_ORIGIN } from "@/config/legal";

export const metadata: Metadata = {
  title: "Disclaimer medis — BINZI",
  description: DISCLAIMER_LEAD,
  alternates: { canonical: `${SITE_ORIGIN}/disclaimer` },
};

export default function DisclaimerPage() {
  return (
    <LegalPage
      breadcrumb="Disclaimer"
      title="Disclaimer medis"
      lead={DISCLAIMER_LEAD}
      notice={<DisclaimerEmergencyNotice />}
      sections={DISCLAIMER_SECTIONS}
    />
  );
}
