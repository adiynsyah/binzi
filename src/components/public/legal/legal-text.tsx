// Small text primitives for the legal and Tentang pages (card S6-05). The
// copy itself lives in the *-content.tsx files, copied verbatim from
// docs/content/legal/*.md; these only carry the shared typography so the
// three legal pages and /tentang read as one family (12c body: 16/1.75,
// text-body, ≤ 72ch).
import Link from "next/link";
import type { ReactNode } from "react";

import { CONTACT_EMAIL } from "@/config/legal";
import { cn } from "@/lib/utils";

const LINK_CLASS =
  "font-bold text-primary-deep underline underline-offset-2 transition-colors duration-200 ease-out hover:text-primary-deeper";

export function P({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "mt-3 max-w-[72ch] text-base leading-[1.75] text-text-body text-pretty",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function List({ children }: { children: ReactNode }) {
  return (
    <ul className="mt-3 grid max-w-[72ch] list-disc gap-2 pl-5 text-base leading-[1.75] text-text-body marker:text-text-meta">
      {children}
    </ul>
  );
}

export function B({ children }: { children: ReactNode }) {
  return <strong className="font-bold text-text">{children}</strong>;
}

/** Internal link inside a sentence (keyboard-focusable, primary-deep). */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={LINK_CLASS}>
      {children}
    </Link>
  );
}

/** mailto: link to the contact mailbox; the address is the link text. */
export function MailLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className={LINK_CLASS}>
      {CONTACT_EMAIL}
    </a>
  );
}
