// /syarat-ketentuan (card S6-05; screens 12d, 12f, 12t). Static page —
// the copy lives in syarat-ketentuan-content.tsx, verbatim from
// docs/content/legal/syarat-ketentuan.md; indexable.
import type { Metadata } from "next";

import { LegalPage } from "@/components/public/legal/legal-page";
import {
  SYARAT_KETENTUAN_LEAD,
  SYARAT_KETENTUAN_SECTIONS,
} from "@/components/public/legal/syarat-ketentuan-content";
import { SITE_ORIGIN } from "@/config/legal";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan — BINZI",
  description: SYARAT_KETENTUAN_LEAD,
  alternates: { canonical: `${SITE_ORIGIN}/syarat-ketentuan` },
};

export default function SyaratKetentuanPage() {
  return (
    <LegalPage
      breadcrumb="Syarat & Ketentuan"
      title="Syarat & Ketentuan"
      lead={SYARAT_KETENTUAN_LEAD}
      sections={SYARAT_KETENTUAN_SECTIONS}
    />
  );
}
