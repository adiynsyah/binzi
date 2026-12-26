// /tentang JSON-LD (card S6-05 decision 8, ABT-06): Organization + Person
// for Google's E-E-A-T signals. No STR number and no engineer data. URLs
// are absolute on the production origin; the logo is a real file under
// public/brand/. Serialized with `<` escaped (\u003c), so no string value
// can close the <script> element early. A data block is never executed,
// so the CSP's script-src is not involved.
import { CONTACT_EMAIL, SITE_ORIGIN } from "@/config/legal";

const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;

export const TENTANG_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: "BINZI",
      url: SITE_ORIGIN,
      email: CONTACT_EMAIL,
      logo: `${SITE_ORIGIN}/brand/logo-binzi.png`,
    },
    {
      "@type": "Person",
      name: "Pundra Dara Avindharin",
      jobTitle: "Nutrisionis",
      worksFor: { "@id": ORGANIZATION_ID },
    },
  ],
} as const;

/** JSON for an inline `application/ld+json` script, `<` escaped. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
