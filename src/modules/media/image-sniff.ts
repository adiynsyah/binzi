// Image type + dimensions from the FILE CONTENT (card S1-06 decision 3,
// PRD §12.3): magic bytes decide the type — never the extension or the
// Content-Type the browser sent — and width × height come from the format
// header. Pure (no I/O, no dependencies), so it runs in Vitest as-is.
//
// Hostile-input rules (owner addition 1): every read is bounds-checked, a
// truncated or inconsistent header answers null, and the JPEG segment walk
// only ever moves forward, so it ends within bytes.length iterations.
//
// EXIF orientation is NOT read (owner addition 2): a phone photo stored
// rotated reports its sensor dimensions, so width/height may be swapped.
// Renderers therefore use a fixed-aspect box + object-cover and treat the
// numbers as a hint only.

export type SniffedImage = {
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
  width: number;
  height: number;
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, prefix: readonly number[], at = 0): boolean {
  if (bytes.length < at + prefix.length) return false;
  return prefix.every((byte, i) => bytes[at + i] === byte);
}

function ascii(bytes: Uint8Array, at: number, text: string): boolean {
  return startsWith(
    bytes,
    Array.from(text, (char) => char.charCodeAt(0)),
    at,
  );
}

function u16be(bytes: Uint8Array, at: number): number {
  return (bytes[at]! << 8) | bytes[at + 1]!;
}

function u16le(bytes: Uint8Array, at: number): number {
  return bytes[at]! | (bytes[at + 1]! << 8);
}

function u24le(bytes: Uint8Array, at: number): number {
  return bytes[at]! | (bytes[at + 1]! << 8) | (bytes[at + 2]! << 16);
}

function u32be(bytes: Uint8Array, at: number): number {
  return (
    bytes[at]! * 0x1000000 +
    ((bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!)
  );
}

function sized(
  mime: SniffedImage["mime"],
  ext: SniffedImage["ext"],
  width: number,
  height: number,
): SniffedImage | null {
  if (!(width > 0 && height > 0)) return null;
  return { mime, ext, width, height };
}

function sniffPng(bytes: Uint8Array): SniffedImage | null {
  // Signature (8) + IHDR length (4) + "IHDR" (4) + width (4) + height (4).
  if (bytes.length < 24 || !ascii(bytes, 12, "IHDR")) return null;
  return sized("image/png", "png", u32be(bytes, 16), u32be(bytes, 20));
}

/** Markers that stand alone, without a length field. */
function isStandaloneMarker(marker: number): boolean {
  return (
    (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01 || marker === 0xd8
  );
}

/** SOF0–SOF15 minus DHT (C4), JPG (C8) and DAC (CC). */
function isStartOfFrame(marker: number): boolean {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc
  );
}

function sniffJpeg(bytes: Uint8Array): SniffedImage | null {
  let i = 2; // after SOI (FF D8)
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    // Fill bytes: any run of 0xFF before the marker code.
    while (i < bytes.length && bytes[i] === 0xff) i += 1;
    if (i >= bytes.length) return null;
    const marker = bytes[i]!;
    i += 1;

    if (isStandaloneMarker(marker)) continue;
    // 0x00 is a stuffed byte, never a marker; EOI/SOS before any frame
    // header means there is no size to read.
    if (marker === 0x00 || marker === 0xd9 || marker === 0xda) return null;

    if (i + 2 > bytes.length) return null;
    const segmentLength = u16be(bytes, i);
    if (segmentLength < 2 || i + segmentLength > bytes.length) return null;

    if (isStartOfFrame(marker)) {
      // length (2) + precision (1) + height (2) + width (2)
      if (segmentLength < 7) return null;
      return sized("image/jpeg", "jpg", u16be(bytes, i + 5), u16be(bytes, i + 3));
    }
    i += segmentLength;
  }
  return null;
}

function sniffWebp(bytes: Uint8Array): SniffedImage | null {
  // RIFF header (12) + first chunk FourCC (4) + chunk size (4); payload at 20.
  if (bytes.length < 20) return null;
  if (ascii(bytes, 12, "VP8 ")) {
    // Frame tag (3) + start code 9D 01 2A + 14-bit width/height (LE).
    if (bytes.length < 30 || !startsWith(bytes, [0x9d, 0x01, 0x2a], 23)) {
      return null;
    }
    return sized(
      "image/webp",
      "webp",
      u16le(bytes, 26) & 0x3fff,
      u16le(bytes, 28) & 0x3fff,
    );
  }
  if (ascii(bytes, 12, "VP8L")) {
    // Signature 0x2F + 14-bit (width - 1) + 14-bit (height - 1), LSB first.
    if (bytes.length < 25 || bytes[20] !== 0x2f) return null;
    const b0 = bytes[21]!;
    const b1 = bytes[22]!;
    const b2 = bytes[23]!;
    const b3 = bytes[24]!;
    const width = 1 + (b0 | ((b1 & 0x3f) << 8));
    const height = 1 + ((b1 >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10));
    return sized("image/webp", "webp", width, height);
  }
  if (ascii(bytes, 12, "VP8X")) {
    // Flags (1) + reserved (3) + 24-bit (width - 1) + 24-bit (height - 1).
    if (bytes.length < 30) return null;
    return sized(
      "image/webp",
      "webp",
      1 + u24le(bytes, 24),
      1 + u24le(bytes, 27),
    );
  }
  return null;
}

/**
 * True when the bytes START like JPEG/PNG/WEBP, whether or not the rest is
 * readable — lets the upload say "rusak" instead of "bukan gambar".
 */
export function hasImageSignature(bytes: Uint8Array): boolean {
  return (
    startsWith(bytes, PNG_SIGNATURE) ||
    startsWith(bytes, [0xff, 0xd8, 0xff]) ||
    (ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP"))
  );
}

/**
 * JPEG, PNG or WEBP with readable, positive dimensions — anything else
 * (SVG, GIF, text, a truncated or corrupt header) is null.
 */
export function sniffImage(bytes: Uint8Array): SniffedImage | null {
  if (startsWith(bytes, PNG_SIGNATURE)) return sniffPng(bytes);
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return sniffJpeg(bytes);
  if (ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP")) {
    return sniffWebp(bytes);
  }
  return null;
}
