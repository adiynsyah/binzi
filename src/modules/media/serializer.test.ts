// Card S1-06: the DTO allowlist — no object key, no URL, no uploader id
// can leave the module, even if a query starts selecting them.
import { describe, expect, it } from "vitest";

import {
  mediaAuditSummary,
  toMediaAssetDTO,
  toMediaUsageDTO,
  type MediaAssetRow,
} from "./serializer";

const row: MediaAssetRow = {
  id: "0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e",
  type: "IMAGE",
  filename: "gambar-netral.png",
  mimeType: "image/png",
  sizeBytes: 1234,
  width: 160,
  height: 90,
  durationSeconds: null,
  altText: "Teks alternatif netral",
  uploadedBy: "u-editor",
  createdAt: new Date("2026-12-02T03:04:05.000Z"),
  uploaderName: "Editor Satu",
};

describe("toMediaAssetDTO", () => {
  it("carries exactly the allowlisted keys", () => {
    const dto = toMediaAssetDTO(row, 2, { canEditAlt: true, canDelete: false });
    expect(Object.keys(dto).sort()).toEqual(
      [
        "actions",
        "altText",
        "createdAt",
        "durationSeconds",
        "filename",
        "height",
        "id",
        "mimeType",
        "sizeBytes",
        "type",
        "uploaderName",
        "usageCount",
        "width",
      ].sort(),
    );
    expect(dto.createdAt).toBe("2026-12-02T03:04:05.000Z");
    expect(dto.usageCount).toBe(2);
  });

  it("drops storageKey / url / uploadedBy even when the row carries them", () => {
    const leaky = {
      ...row,
      storageKey: "images/2026/12/0b7c2f7e-7a40-4c55-9b0f-1f2a3b4c5d6e.png",
      url: "https://example.invalid/x.png",
    } as MediaAssetRow;
    const json = JSON.stringify(
      toMediaAssetDTO(leaky, 0, { canEditAlt: false, canDelete: false }),
    );
    expect(json).not.toContain("images/2026");
    expect(json).not.toContain("example.invalid");
    expect(json).not.toContain("u-editor");
  });
});

describe("toMediaUsageDTO", () => {
  it("course cover → title, status, builder link", () => {
    expect(
      toMediaUsageDTO({
        mediaId: row.id,
        courseId: "c-1",
        courseTitle: "Kursus netral",
        courseStatus: "PUBLISHED",
      }),
    ).toEqual({
      kind: "COURSE_COVER",
      title: "Kursus netral",
      status: "PUBLISHED",
      href: "/cms/kursus/c-1",
    });
  });
});

describe("mediaAuditSummary", () => {
  it("id, filename, alt only", () => {
    expect(
      mediaAuditSummary({ ...row, storageKey: "images/x" } as typeof row),
    ).toEqual({ id: row.id, filename: row.filename, altText: row.altText });
  });
});
