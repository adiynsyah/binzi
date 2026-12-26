// The shared legal-page pattern (card S6-05; screens 12c desktop, 12d/12e
// content column, 12f mobile, 12t tablet). Server component, no JS:
// - header: breadcrumb text, h1, date + version chips from src/config/legal;
// - optional notice right under the lead (12e "Keadaan darurat" box);
// - "Isi halaman": ≥ 1024 a sticky card in the RIGHT column (12c — the
//   owner confirmed 12c over the card's "kiri"); below 1024 a card above
//   the sections (12f one column, 12t two columns), the first four entries
//   visible and the rest behind a native <details> "+ N bagian lagi";
// - numbered sections, each an <h2> anchored by id (scroll-mt clears the
//   sticky header).
// Copy comes from the *-content.tsx files (docs/content/legal/*.md).
import type { ReactNode } from "react";

import { PageContainer } from "@/components/shared/page-container";
import {
  LEGAL_EFFECTIVE_DATE,
  LEGAL_VERSION,
  formatLegalDate,
} from "@/config/legal";

export type LegalSection = {
  /** Anchor id (stable, ascii). */
  id: string;
  title: string;
  body: ReactNode;
};

export type LegalPageProps = {
  /** Breadcrumb label after "Beranda /". */
  breadcrumb: string;
  title: string;
  lead: ReactNode;
  /** Rendered between the lead and the sections (Disclaimer 12e). */
  notice?: ReactNode;
  sections: readonly LegalSection[];
};

/** Entries visible in the < 1024 card before "+ N bagian lagi" (12f/12t). */
const COMPACT_TOC_VISIBLE = 4;

function sectionNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

const TOC_LABEL_CLASS =
  "font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-text-subtle";
const TOC_LINK_CLASS =
  "flex min-h-11 items-center text-[13.5px] font-bold leading-[1.45] text-text transition-colors duration-200 ease-out hover:text-primary-deep lg:min-h-0 lg:py-1";

function TocLink({ section, index }: { section: LegalSection; index: number }) {
  return (
    <a href={`#${section.id}`} className={TOC_LINK_CLASS}>
      {sectionNumber(index)} {section.title}
    </a>
  );
}

export function LegalPage({
  breadcrumb,
  title,
  lead,
  notice,
  sections,
}: LegalPageProps) {
  const visible = sections.slice(0, COMPACT_TOC_VISIBLE);
  const rest = sections.slice(COMPACT_TOC_VISIBLE);

  return (
    <PageContainer className="pt-8 pb-14 sm:pt-10 lg:pb-16">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-14">
        <article>
          <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.14em] text-text-subtle">
            Beranda / {breadcrumb}
          </p>
          <h1 className="mt-3 text-[32px] font-black leading-[1.1] tracking-[-0.03em] text-text text-balance sm:text-[42px]">
            {title}
          </h1>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <span className="inline-flex h-8 items-center rounded-pill bg-fill px-3 font-mono text-xs font-medium text-text-muted">
              Berlaku sejak {formatLegalDate(LEGAL_EFFECTIVE_DATE)}
            </span>
            <span className="inline-flex h-8 items-center rounded-pill bg-fill px-3 font-mono text-xs font-medium text-text-muted">
              Versi {LEGAL_VERSION}
            </span>
          </div>
          <p className="mt-5 max-w-[68ch] text-[17px] leading-[1.7] text-text-body text-pretty sm:text-[17.5px]">
            {lead}
          </p>

          {notice}

          {/* < 1024: the "Isi halaman" card above the sections (12f/12t). */}
          <nav
            aria-label="Isi halaman"
            className="mt-6 rounded-card border border-border-soft bg-surface-2 px-4 py-4 sm:px-5 lg:hidden"
          >
            <p className={TOC_LABEL_CLASS}>Isi halaman</p>
            <div className="mt-2 grid sm:grid-cols-2 sm:gap-x-6">
              {visible.map((section, index) => (
                <TocLink key={section.id} section={section} index={index} />
              ))}
            </div>
            {rest.length > 0 ? (
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center text-[13.5px] text-text-meta group-open:hidden [&::-webkit-details-marker]:hidden">
                  + {rest.length} bagian lagi
                </summary>
                <div className="grid sm:grid-cols-2 sm:gap-x-6">
                  {rest.map((section, index) => (
                    <TocLink
                      key={section.id}
                      section={section}
                      index={index + COMPACT_TOC_VISIBLE}
                    />
                  ))}
                </div>
              </details>
            ) : null}
          </nav>

          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-judul`}
              className="mt-9 scroll-mt-[84px] lg:scroll-mt-[100px]"
            >
              <h2
                id={`${section.id}-judul`}
                className="text-[21px] font-black leading-[1.3] tracking-[-0.018em] text-text sm:text-[23px]"
              >
                <span className="mr-2.5 font-mono text-sm font-medium text-text-meta">
                  {sectionNumber(index)}
                </span>
                {section.title}
              </h2>
              {section.body}
            </section>
          ))}
        </article>

        {/* ≥ 1024: sticky "Isi halaman" in the right column (12c). */}
        <nav
          aria-label="Isi halaman"
          className="sticky top-[100px] hidden rounded-card border border-border bg-surface-2 px-5 py-5 lg:block"
        >
          <p className={TOC_LABEL_CLASS}>Isi halaman</p>
          <div className="mt-3 grid gap-1.5">
            {sections.map((section, index) => (
              <TocLink key={section.id} section={section} index={index} />
            ))}
          </div>
        </nav>
      </div>
    </PageContainer>
  );
}
