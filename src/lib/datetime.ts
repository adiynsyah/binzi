// Date/time formatting shared by email + CMS (card S1-08 §6).
//
// Deliberately WITHOUT "use client": the approval queue renders timestamps
// server-side only, so Intl always runs on Node with one ICU set — no
// Node-vs-browser hydration mismatch is possible (owner review addition).
// Pure function, no config imports: safe anywhere.

/** Formats a timestamp in WIB as "3 Okt 2026 14.05 WIB" (design 15a). */
export function formatWib(date: Date): string {
  const formatted = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);
  return `${formatted.replace(/,\s*/, " ")} WIB`;
}

/** Formats a timestamp in WIB as "24 Agu 2026" (card S5-03 §6) — the
 *  date-only sibling of formatWib for the grades table's Tanggal column. */
export function formatWibDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar-day number in WIB (UTC+7, no DST) — never the UTC date. */
function wibDayNumber(date: Date): number {
  return Math.floor((date.getTime() + WIB_OFFSET_MS) / DAY_MS);
}

/**
 * "Terakhir aktif" (card S5-06 §8, screen 25a): "Hari ini 08.12" on the
 * same WIB calendar day as `now`, "Kemarin" on the day before, otherwise
 * formatWibDate. Server-rendered only (same reason as formatWib).
 */
export function formatWibActivity(date: Date, now: Date = new Date()): string {
  const days = wibDayNumber(now) - wibDayNumber(date);
  if (days === 0) {
    const time = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(date);
    return `Hari ini ${time}`;
  }
  if (days === 1) return "Kemarin";
  return formatWibDate(date);
}
