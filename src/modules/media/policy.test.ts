// Card S1-06 decision 8: the whole decision table.
import { describe, expect, it } from "vitest";

import { ForbiddenError } from "@/lib/errors";

import {
  assertCanDelete,
  assertCanEditAlt,
  assertCanUseMedia,
  mediaActionsFor,
  type MediaActor,
} from "./policy";

const editor: MediaActor = { id: "u-editor", role: "EDITOR" };
const admin: MediaActor = { id: "u-admin", role: "ADMIN" };
const superAdmin: MediaActor = { id: "u-super", role: "SUPER_ADMIN" };
const member: MediaActor = { id: "u-member", role: "MEMBER" };

const ownedByEditor = { uploadedBy: "u-editor" };
const ownedByAdmin = { uploadedBy: "u-admin" };

describe("assertCanUseMedia (list, detail, upload, pick)", () => {
  it.each([editor, admin, superAdmin])("$role passes", (actor) => {
    expect(() => assertCanUseMedia(actor)).not.toThrow();
  });

  it("MEMBER → 403 naming the role ahli gizi", () => {
    expect(() => assertCanUseMedia(member)).toThrow(
      "Aksi ini memerlukan peran ahli gizi",
    );
    expect(() => assertCanUseMedia(member)).toThrow(ForbiddenError);
  });
});

describe("mediaActionsFor (edit alt / delete)", () => {
  it.each([
    ["EDITOR on own asset", editor, ownedByEditor, true],
    ["EDITOR on an ADMIN's asset", editor, ownedByAdmin, false],
    ["ADMIN on an EDITOR's asset", admin, ownedByEditor, true],
    ["SUPER_ADMIN on any asset", superAdmin, ownedByEditor, true],
    ["MEMBER even on 'own' asset", { id: "u-member", role: "MEMBER" } as MediaActor, { uploadedBy: "u-member" }, false],
  ] as const)("%s → %s", (_label, actor, asset, allowed) => {
    expect(mediaActionsFor(actor, asset)).toEqual({
      canEditAlt: allowed,
      canDelete: allowed,
    });
  });

  it("EDITOR may not delete an ADMIN's asset (403)", () => {
    expect(() => assertCanDelete(editor, ownedByAdmin)).toThrow(ForbiddenError);
    expect(() => assertCanDelete(editor, ownedByEditor)).not.toThrow();
  });

  it("EDITOR may not edit the alt of an ADMIN's asset (403)", () => {
    expect(() => assertCanEditAlt(editor, ownedByAdmin)).toThrow(ForbiddenError);
    expect(() => assertCanEditAlt(admin, ownedByEditor)).not.toThrow();
  });
});
