// Card S1-06 §2: the media contracts — URL query falls back to defaults
// (never 400/500), alt text 1–125 after trim.
import { describe, expect, it } from "vitest";

import {
  altTextField,
  mediaListQuery,
  mediaPickerQuery,
  updateAltInput,
  UPLOAD_MESSAGES,
} from "./schema";

describe("mediaListQuery", () => {
  it("empty → defaults", () => {
    expect(mediaListQuery.parse({})).toEqual({
      q: "",
      saring: "semua",
      urut: "terbaru",
      tampil: 24,
      aset: undefined,
    });
  });

  it("unknown values fall back instead of failing", () => {
    expect(
      mediaListQuery.parse({
        q: 42,
        saring: "dokumen",
        urut: "acak",
        tampil: "banyak",
        aset: "bukan-uuid",
      }),
    ).toEqual({ q: "", saring: "semua", urut: "terbaru", tampil: 24, aset: undefined });
  });

  it("accepts every known filter and sort", () => {
    for (const saring of ["semua", "gambar", "video", "tidak-dipakai"]) {
      expect(mediaListQuery.parse({ saring }).saring).toBe(saring);
    }
    for (const urut of ["terbaru", "terlama", "nama"]) {
      expect(mediaListQuery.parse({ urut }).urut).toBe(urut);
    }
  });

  it("tampil rounds up to steps of 24 and caps at 240", () => {
    expect(mediaListQuery.parse({ tampil: "48" }).tampil).toBe(48);
    expect(mediaListQuery.parse({ tampil: "30" }).tampil).toBe(48);
    expect(mediaListQuery.parse({ tampil: "1" }).tampil).toBe(24);
    expect(mediaListQuery.parse({ tampil: "100000" }).tampil).toBe(240);
    expect(mediaListQuery.parse({ tampil: "0" }).tampil).toBe(24);
  });

  it("q is trimmed and cut to 100 characters; arrays take the first value", () => {
    expect(mediaListQuery.parse({ q: "  sampul  " }).q).toBe("sampul");
    expect(mediaListQuery.parse({ q: "x".repeat(150) }).q).toHaveLength(100);
    expect(mediaListQuery.parse({ q: ["a", "b"] }).q).toBe("a");
  });

  it("aset keeps a valid UUID", () => {
    const id = "0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e";
    expect(mediaListQuery.parse({ aset: id }).aset).toBe(id);
  });
});

describe("mediaPickerQuery", () => {
  it("only q, with the same fallback", () => {
    expect(mediaPickerQuery.parse({ q: " cari ", jenis: "gambar" })).toEqual({ q: "cari" });
    expect(mediaPickerQuery.parse({})).toEqual({ q: "" });
  });
});

describe("alt text", () => {
  it("trims, requires 1–125 characters", () => {
    expect(altTextField.parse("  Teks netral  ")).toBe("Teks netral");
    expect(altTextField.safeParse("   ").error?.issues[0]?.message).toBe(
      UPLOAD_MESSAGES.altRequired,
    );
    expect(altTextField.safeParse("a".repeat(125)).success).toBe(true);
    expect(altTextField.safeParse("a".repeat(126)).error?.issues[0]?.message).toBe(
      UPLOAD_MESSAGES.altTooLong,
    );
  });

  it("updateAltInput is strict", () => {
    expect(updateAltInput.safeParse({ altText: "ok", extra: 1 }).success).toBe(false);
  });
});
