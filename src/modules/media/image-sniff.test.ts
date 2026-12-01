// Card S1-06 §2: sniffImage over hand-built byte fixtures — one per format
// and variant, plus the hostile/invalid inputs (owner addition 1).
import { describe, expect, it } from "vitest";

import { hasImageSignature, sniffImage } from "./image-sniff";

const bytes = (...parts: (number[] | Uint8Array)[]) =>
  Uint8Array.from(parts.flatMap((part) => Array.from(part)));
const text = (value: string) => Array.from(value, (c) => c.charCodeAt(0));
const be16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const be32 = (n: number) => [
  (n >>> 24) & 0xff,
  (n >> 16) & 0xff,
  (n >> 8) & 0xff,
  n & 0xff,
];
const le16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
const le24 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];

function png(width: number, height: number): Uint8Array {
  return bytes(
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    be32(13),
    text("IHDR"),
    be32(width),
    be32(height),
    [8, 6, 0, 0, 0], // depth, colour type, compression, filter, interlace
    [0, 0, 0, 0], // CRC (not checked)
  );
}

/** A JPEG segment: FF marker + big-endian length (incl. itself) + payload. */
function segment(marker: number, payload: number[]): number[] {
  return [0xff, marker, ...be16(payload.length + 2), ...payload];
}

function sof(marker: number, width: number, height: number): number[] {
  return segment(marker, [8, ...be16(height), ...be16(width), 3, 1, 0x11, 0]);
}

function jpeg(...segments: number[][]): Uint8Array {
  return bytes([0xff, 0xd8], ...segments, [0xff, 0xd9]);
}

function riff(chunk: string, payload: number[]): Uint8Array {
  const body = [...text("WEBP"), ...text(chunk), ...le24(payload.length), 0, ...payload];
  return bytes(text("RIFF"), le24(body.length), [0], body);
}

describe("sniffImage — PNG", () => {
  it("reads width × height from IHDR", () => {
    expect(sniffImage(png(1600, 900))).toEqual({
      mime: "image/png",
      ext: "png",
      width: 1600,
      height: 900,
    });
  });

  it("a truncated IHDR → null", () => {
    expect(sniffImage(png(10, 10).slice(0, 20))).toBeNull();
  });

  it("zero dimensions → null", () => {
    expect(sniffImage(png(0, 10))).toBeNull();
  });
});

describe("sniffImage — JPEG", () => {
  it("SOF0 right after SOI", () => {
    expect(sniffImage(jpeg(sof(0xc0, 800, 600)))).toEqual({
      mime: "image/jpeg",
      ext: "jpg",
      width: 800,
      height: 600,
    });
  });

  it("skips APP0/APP1/COM/DQT/DHT segments before SOF2 (progressive)", () => {
    const image = jpeg(
      segment(0xe0, [...text("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
      segment(0xe1, [...text("Exif"), 0, 0, ...new Array(40).fill(7)]),
      segment(0xfe, text("komentar")),
      segment(0xdb, new Array(65).fill(1)),
      segment(0xc4, new Array(20).fill(2)),
      sof(0xc2, 1200, 800),
    );
    expect(sniffImage(image)).toMatchObject({ width: 1200, height: 800 });
  });

  it("skips 0xFF fill bytes and standalone markers (RSTn, TEM)", () => {
    const image = jpeg(
      [0xff, 0xff, 0xff], // fill before the next marker
      [0xff, 0xd0], // RST0, no length
      [0xff, 0x01], // TEM, no length
      sof(0xc1, 64, 32),
    );
    expect(sniffImage(image)).toMatchObject({ width: 64, height: 32 });
  });

  it("SOS before any frame header → null", () => {
    expect(sniffImage(jpeg(segment(0xda, [1, 2, 3])))).toBeNull();
  });

  it("EOI before any frame header → null", () => {
    expect(sniffImage(jpeg(segment(0xe0, [1, 2])))).toBeNull();
  });

  it.each([
    ["length 0", [0xff, 0xe0, 0x00, 0x00]],
    ["length 1", [0xff, 0xe0, 0x00, 0x01]],
    ["length past the end of the file", [0xff, 0xe0, 0xff, 0xf0, 1, 2, 3]],
  ])("a segment with %s → null, quickly", (_label, seg) => {
    const image = bytes([0xff, 0xd8], seg);
    const started = performance.now();
    expect(sniffImage(image)).toBeNull();
    expect(performance.now() - started).toBeLessThan(50);
  });

  it("a long run of 0xFF fill bytes ends without a marker → null", () => {
    const image = bytes([0xff, 0xd8], new Array(100_000).fill(0xff));
    expect(sniffImage(image)).toBeNull();
  });

  it("a SOF segment too short to hold the size → null", () => {
    expect(sniffImage(jpeg(segment(0xc0, [8, 0, 1])))).toBeNull();
  });

  it("the header cut off mid-file → null", () => {
    const full = jpeg(segment(0xe0, new Array(30).fill(0)), sof(0xc0, 10, 10));
    expect(sniffImage(full.slice(0, 20))).toBeNull();
  });

  it("garbage instead of a marker → null", () => {
    expect(sniffImage(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0x12, 0x34]))).toBeNull();
  });
});

describe("sniffImage — WEBP", () => {
  it("lossy VP8", () => {
    const payload = [0, 0, 0, 0x9d, 0x01, 0x2a, ...le16(640), ...le16(480), 0, 0];
    expect(sniffImage(riff("VP8 ", payload))).toEqual({
      mime: "image/webp",
      ext: "webp",
      width: 640,
      height: 480,
    });
  });

  it("VP8 without the start code → null", () => {
    const payload = [0, 0, 0, 0, 0, 0, ...le16(640), ...le16(480), 0, 0];
    expect(sniffImage(riff("VP8 ", payload))).toBeNull();
  });

  it("lossless VP8L", () => {
    const w = 300;
    const h = 7000;
    const packed = (w - 1) | ((h - 1) << 14);
    const payload = [
      0x2f,
      packed & 0xff,
      (packed >> 8) & 0xff,
      (packed >> 16) & 0xff,
      (packed >>> 24) & 0xff,
    ];
    expect(sniffImage(riff("VP8L", payload))).toMatchObject({
      width: 300,
      height: 7000,
    });
  });

  it("extended VP8X", () => {
    const payload = [0x10, 0, 0, 0, ...le24(1599), ...le24(899)];
    expect(sniffImage(riff("VP8X", payload))).toMatchObject({
      width: 1600,
      height: 900,
    });
  });

  it("an unknown chunk → null", () => {
    expect(sniffImage(riff("ALPH", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]))).toBeNull();
  });

  it("a RIFF header alone → null", () => {
    expect(sniffImage(riff("VP8X", []).slice(0, 16))).toBeNull();
  });
});

describe("sniffImage — rejected formats", () => {
  it("SVG (text starting with <svg) → null", () => {
    expect(
      sniffImage(bytes(text('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))),
    ).toBeNull();
  });

  it("SVG with an XML prolog → null", () => {
    expect(sniffImage(bytes(text('<?xml version="1.0"?><svg/>')))).toBeNull();
  });

  it("GIF → null", () => {
    expect(
      sniffImage(bytes(text("GIF89a"), le16(10), le16(10), [0, 0, 0])),
    ).toBeNull();
  });

  it("plain text (e.g. renamed to .png) → null", () => {
    expect(sniffImage(bytes(text("ini bukan gambar sama sekali")))).toBeNull();
  });

  it("empty input → null", () => {
    expect(sniffImage(new Uint8Array(0))).toBeNull();
  });
});

describe("hasImageSignature", () => {
  it("true for a damaged JPEG/PNG/WEBP, false for SVG/GIF/text", () => {
    expect(hasImageSignature(png(10, 10).slice(0, 12))).toBe(true);
    expect(hasImageSignature(bytes([0xff, 0xd8, 0xff, 0x00]))).toBe(true);
    expect(hasImageSignature(riff("ALPH", [1]))).toBe(true);
    expect(hasImageSignature(bytes(text("<svg/>")))).toBe(false);
    expect(hasImageSignature(bytes(text("GIF89a")))).toBe(false);
    expect(hasImageSignature(bytes(text("teks")))).toBe(false);
  });
});
