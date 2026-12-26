// /tentang (card S6-05; screens 4a, 4b, 4t; ABT-01…06). Static page — the
// copy lives in TentangContent, verbatim from docs/content/legal/tentang.md;
// indexable, with the Organization + Person JSON-LD (ABT-06) as an inline
// data block (`<` escaped — see tentang-json-ld.ts).
import type { Metadata } from "next";

import { TentangContent } from "@/components/public/tentang/tentang-content";
import {
  TENTANG_JSON_LD,
  serializeJsonLd,
} from "@/components/public/tentang/tentang-json-ld";
import { SITE_ORIGIN } from "@/config/legal";

export const metadata: Metadata = {
  title: "Tentang Kami — BINZI",
  description:
    "BINZI adalah tempat belajar gizi berbahasa Indonesia: kursus video pendek dan quiz berpembahasan. Semuanya gratis, dan tidak ada materi kesehatan yang tayang sebelum ditinjau ahli gizi.",
  alternates: { canonical: `${SITE_ORIGIN}/tentang` },
};

export default function TentangPage() {
  return (
    <>
      {/* A data block, never executed. Text children of <script> are
          written raw by React (no HTML escaping), so no
          dangerouslySetInnerHTML is needed (banned in src/**, eslint
          react/no-danger); serializeJsonLd escapes `<` so the JSON can
          never close the element. */}
      <script type="application/ld+json">
        {serializeJsonLd(TENTANG_JSON_LD)}
      </script>
      <TentangContent />
    </>
  );
}
