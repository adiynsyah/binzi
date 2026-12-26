// @vitest-environment jsdom
import "../../ui/test-env";

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import DisclaimerPage from "@/app/(public)/disclaimer/page";
import KebijakanPrivasiPage from "@/app/(public)/kebijakan-privasi/page";
import SyaratKetentuanPage from "@/app/(public)/syarat-ketentuan/page";
import TentangPage from "@/app/(public)/tentang/page";
import {
  LEGAL_EFFECTIVE_DATE,
  LEGAL_VERSION,
  formatLegalDate,
} from "@/config/legal";

import { TENTANG_JSON_LD, serializeJsonLd } from "../tentang/tentang-json-ld";

// Card S6-05 "Tes · komponen": every page carries its key sentences, the
// date comes from the constant, no placeholder survives — and, stronger,
// EVERY line of docs/content/legal/<page>.md (comments dropped, markdown
// syntax stripped) appears in the rendered text, so page and source can
// never drift apart silently.

const PAGES: readonly { file: string; element: () => ReactElement }[] = [
  { file: "tentang.md", element: () => <TentangPage /> },
  { file: "syarat-ketentuan.md", element: () => <SyaratKetentuanPage /> },
  { file: "kebijakan-privasi.md", element: () => <KebijakanPrivasiPage /> },
  { file: "disclaimer.md", element: () => <DisclaimerPage /> },
];

const EFFECTIVE = formatLegalDate(LEGAL_EFFECTIVE_DATE);

function readSource(file: string): string {
  // process.cwd(): vitest runs from the repo root, and import.meta.url is
  // not a file: URL under the jsdom environment.
  return readFileSync(resolve(process.cwd(), "docs/content/legal", file), "utf8");
}

/** Text fragments a reader must find on the page, from one .md file. */
function sourceFragments(markdown: string): string[] {
  const withoutComments = markdown.replace(/<!--[\s\S]*?-->/g, "");
  const fragments: string[] = [];
  for (const rawLine of withoutComments.split("\n")) {
    let line = rawLine.trim();
    if (!line || /^\|[-\s|]+\|$/.test(line)) continue; // blank / table rule
    line = line
      .replace(/\{LEGAL_EFFECTIVE_DATE\}/g, EFFECTIVE)
      .replace(/^#+\s+(\d+\.\s+)?/, "") // headings (+ "1. " numbering)
      .replace(/^>\s+/, "") // blockquote
      .replace(/^-\s+/, "") // bullet
      .replace(/^\d+\.\s+/, "") // ordered list
      .replace(/\*\*/g, "") // bold
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); // links → text
    if (line.startsWith("|")) {
      fragments.push(
        ...line
          .split("|")
          .map((cell) => cell.trim())
          .filter(Boolean),
      );
    } else {
      // "Berlaku sejak X · Versi 1.0" renders as two chips.
      fragments.push(...line.split(" · ").map((part) => part.trim()));
    }
  }
  return fragments.filter(Boolean);
}

/** Whitespace-free text: element boundaries and line wraps never matter. */
function squash(text: string): string {
  return text.replace(/\s+/g, "");
}

describe.each(PAGES)("$file", ({ file, element }) => {
  it("renders every line of the source text verbatim", () => {
    const { container } = render(element());
    const rendered = squash(container.textContent ?? "");
    const missing = sourceFragments(readSource(file)).filter(
      (fragment) => !rendered.includes(squash(fragment)),
    );
    expect(missing).toEqual([]);
  });

  it("leaves no placeholder or maintainer note behind", () => {
    const { container } = render(element());
    const text = container.textContent ?? "";
    for (const leftover of [
      "[ISI",
      "KONFIRMASI",
      "Segera hadir",
      "<!--",
      "TINJAU AHLI GIZI",
      "{LEGAL_EFFECTIVE_DATE}",
      "STR ",
    ]) {
      expect(text, leftover).not.toContain(leftover);
    }
  });

  it("names the contact mailbox as a mailto link", () => {
    const { container } = render(element());
    expect(container.textContent).toContain("halo@binzi.id");
    expect(container.querySelector('a[href="mailto:halo@binzi.id"]')).toBeTruthy();
  });
});

describe("the three legal pages", () => {
  it.each([
    ["syarat-ketentuan", <SyaratKetentuanPage key="sk" />],
    ["kebijakan-privasi", <KebijakanPrivasiPage key="kp" />],
    ["disclaimer", <DisclaimerPage key="d" />],
  ])("%s shows the effective date and version from src/config/legal", (_name, page) => {
    const { container } = render(page);
    expect(container.textContent).toContain(`Berlaku sejak ${EFFECTIVE}`);
    expect(container.textContent).toContain(`Versi ${LEGAL_VERSION}`);
  });

  it("formats the date in long Indonesian form, in WIB", () => {
    expect(formatLegalDate("2027-01-04")).toBe("4 Januari 2027");
    // WIB midnight never slides to the previous UTC day.
    expect(formatLegalDate("2027-03-01")).toBe("1 Maret 2027");
  });

  it("S&K and Kebijakan Privasi name the operator", () => {
    for (const page of [<SyaratKetentuanPage key="sk" />, <KebijakanPrivasiPage key="kp" />]) {
      const { container, unmount } = render(page);
      expect(container.textContent).toContain("Pundra Dara Avindharin");
      unmount();
    }
  });

  it("Kebijakan Privasi lists every server location", () => {
    const { container } = render(<KebijakanPrivasiPage />);
    for (const location of [
      "Singapura",
      "Jaringan global Cloudflare",
      "Jaringan Cloudflare",
      "Jepang (Tokyo)",
      "Jaringan global Google",
    ]) {
      expect(container.textContent, location).toContain(location);
    }
  });

  it("Disclaimer puts the 119 emergency box above the first section", () => {
    const { container } = render(<DisclaimerPage />);
    const note = container.querySelector('[role="note"]');
    expect(note?.textContent).toContain("119");
    const firstSection = container.querySelector("section");
    expect(
      note!.compareDocumentPosition(firstSection!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("internal links point at the other legal pages", () => {
    const { container } = render(<SyaratKetentuanPage />);
    expect(container.querySelector('a[href="/kebijakan-privasi"]')).toBeTruthy();
    expect(container.querySelector('a[href="/disclaimer"]')).toBeTruthy();
  });
});

describe("/tentang", () => {
  it("carries 119, the Disclaimer link and the WhatsApp redirect", () => {
    const { container } = render(<TentangPage />);
    expect(container.textContent).toContain("119");
    expect(container.querySelector('a[href="/disclaimer"]')).toBeTruthy();
    const whatsapp = container.querySelector('a[href="/api/konsultasi/whatsapp"]');
    expect(whatsapp?.getAttribute("target")).toBe("_blank");
    // Email only — no contact form.
    expect(container.querySelector("form")).toBeNull();
  });

  it("embeds Organization + Person JSON-LD with `<` escaped", () => {
    const { container } = render(<TentangPage />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const parsed = JSON.parse(script?.textContent ?? "{}") as typeof TENTANG_JSON_LD;
    const [organization, person] = parsed["@graph"];
    expect(organization).toMatchObject({
      "@type": "Organization",
      name: "BINZI",
      url: "https://binzi.id",
      email: "halo@binzi.id",
      logo: "https://binzi.id/brand/logo-binzi.png",
    });
    expect(person).toMatchObject({
      "@type": "Person",
      name: "Pundra Dara Avindharin",
      jobTitle: "Nutrisionis",
      worksFor: { "@id": organization["@id"] },
    });
    expect(script?.textContent).not.toMatch(/STR|Adiyansyah/);
  });

  it("serializeJsonLd escapes every `<`", () => {
    const out = serializeJsonLd({ x: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ x: "</script><script>alert(1)</script>" });
  });
});
