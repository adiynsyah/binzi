import { describe, expect, it } from "vitest";

import { formatWib, formatWibActivity, formatWibDate } from "./datetime";

// Pinned instants (UTC input → WIB = UTC+7 output). The exact strings keep
// the formatter honest about id-ID month abbreviations, "numeric" days
// (no leading zero), 2-digit 24-hour clock with "." separator, and the
// date shift when UTC evening rolls past midnight in Jakarta.
describe("formatWib", () => {
  it("formats a UTC instant as tanggal, jam, dan WIB", () => {
    expect(formatWib(new Date("2026-09-19T02:14:00Z"))).toBe(
      "19 Sep 2026 09.14 WIB",
    );
  });

  it("shifts to the next calendar day when UTC evening passes midnight WIB", () => {
    expect(formatWib(new Date("2026-10-28T17:05:00Z"))).toBe(
      "29 Okt 2026 00.05 WIB",
    );
  });

  it("keeps single-digit days unpadded and minutes zero-padded", () => {
    expect(formatWib(new Date("2026-01-05T03:01:00Z"))).toBe(
      "5 Jan 2026 10.01 WIB",
    );
  });
});

// Card S5-03 §6: same pinned-instant discipline for the date-only variant —
// including the day roll at 18:30 UTC (01:30 WIB the next day).
describe("formatWibDate", () => {
  it("formats a UTC instant as tanggal singkat WIB", () => {
    expect(formatWibDate(new Date("2026-09-19T02:14:00Z"))).toBe(
      "19 Sep 2026",
    );
  });

  it("shifts to the next calendar day when UTC evening passes midnight WIB", () => {
    expect(formatWibDate(new Date("2026-08-23T18:30:00Z"))).toBe(
      "24 Agu 2026",
    );
  });

  it("keeps single-digit days unpadded", () => {
    expect(formatWibDate(new Date("2026-01-05T03:01:00Z"))).toBe("5 Jan 2026");
  });
});

// Card S5-06: "Terakhir aktif" — calendar days are WIB days, so the
// boundary sits at 17.00 UTC, not at UTC midnight.
describe("formatWibActivity", () => {
  // now = 30 Nov 2026 10.00 WIB
  const now = new Date("2026-11-30T03:00:00Z");

  it("same WIB day → 'Hari ini HH.MM'", () => {
    expect(formatWibActivity(new Date("2026-11-30T01:12:00Z"), now)).toBe(
      "Hari ini 08.12",
    );
  });

  it("previous WIB day → 'Kemarin'; older → the WIB date", () => {
    expect(formatWibActivity(new Date("2026-11-29T05:00:00Z"), now)).toBe(
      "Kemarin",
    );
    expect(formatWibActivity(new Date("2026-11-20T05:00:00Z"), now)).toBe(
      "20 Nov 2026",
    );
  });

  it("WIB midnight boundary: 16.59 UTC is yesterday, 17.00 UTC is today", () => {
    // now = 1 Des 2026 08.00 WIB (01.00 UTC). Same UTC date as neither
    // instant below, so a UTC comparison gets both wrong.
    const morning = new Date("2026-12-01T01:00:00Z");
    expect(formatWibActivity(new Date("2026-11-30T16:59:00Z"), morning)).toBe(
      "Kemarin",
    );
    expect(formatWibActivity(new Date("2026-11-30T17:00:00Z"), morning)).toBe(
      "Hari ini 00.00",
    );
  });
});
