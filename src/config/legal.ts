// Legal page constants (card S6-05 decision 2). ONE effective date for the
// three legal pages (`{LEGAL_EFFECTIVE_DATE}` in docs/content/legal/*.md):
// on launch day, change this single value. Plain constants — no env, no
// server imports — so the pages stay static and any component may read it.

/** Calendar date (WIB) the current legal texts take effect. */
export const LEGAL_EFFECTIVE_DATE = "2027-01-04";

/** Version shown next to the date on all three legal pages. */
export const LEGAL_VERSION = "1.0";

/** Public origin for canonical URLs and the /tentang JSON-LD — always the
 *  production domain, so preview deployments never claim to be canonical. */
export const SITE_ORIGIN = "https://binzi.id";

/** Contact mailbox named throughout the legal texts. */
export const CONTACT_EMAIL = "halo@binzi.id";

/**
 * "4 Januari 2027": long month, Indonesian, in WIB. The date is parsed as
 * WIB midnight (`T00:00:00+07:00`), so the calendar day never shifts with
 * the server's or the browser's time zone.
 */
export function formatLegalDate(isoDate: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${isoDate}T00:00:00+07:00`));
}
