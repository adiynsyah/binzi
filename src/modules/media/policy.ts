// Who may do what with media assets (card S1-06 decision 8).
//
// Deliberate deviation from the 24a note ("ahli gizi hanya melihat aset
// miliknya"), following the owner's 24 Oct course decision: EDITORs edit
// EVERY course, so they must see and use EVERY asset as a cover.
//
//   | Action                              | EDITOR       | ADMIN / SUPER_ADMIN |
//   |-------------------------------------|--------------|---------------------|
//   | list, detail, usage, pick as cover  | all          | all                 |
//   | upload                              | yes          | yes                 |
//   | edit the asset's default alt text   | own assets   | all                 |
//   | delete an unused asset              | own assets   | all                 |
//   | delete an asset still in use        | no (409)     | no (409)            |
//
// The usage rule (409) lives in the delete transaction, not here: it
// depends on data that can change between render and click.
import { ForbiddenError } from "@/lib/errors";
import { roleAtLeast, type UserRole } from "@/lib/rbac";
import { roleRequiredMessage } from "@/modules/user/schema";

export type MediaActor = { id: string; role: UserRole };

export const MEDIA_FORBIDDEN_MESSAGE = roleRequiredMessage("EDITOR");
export const NOT_OWNER_MESSAGE =
  "Hanya pengunggah atau admin yang bisa mengubah aset ini.";

/** Role gate for every media endpoint — BEFORE input parsing. */
export function assertCanUseMedia(actor: MediaActor): void {
  if (!roleAtLeast(actor.role, "EDITOR")) {
    throw new ForbiddenError(MEDIA_FORBIDDEN_MESSAGE);
  }
}

export type MediaActions = { canEditAlt: boolean; canDelete: boolean };

/** Ownership-sensitive actions; one source for buttons and transactions. */
export function mediaActionsFor(
  actor: MediaActor,
  asset: { uploadedBy: string },
): MediaActions {
  const allowed =
    roleAtLeast(actor.role, "ADMIN") ||
    (roleAtLeast(actor.role, "EDITOR") && asset.uploadedBy === actor.id);
  return { canEditAlt: allowed, canDelete: allowed };
}

export function assertCanEditAlt(
  actor: MediaActor,
  asset: { uploadedBy: string },
): void {
  if (!mediaActionsFor(actor, asset).canEditAlt) {
    throw new ForbiddenError(NOT_OWNER_MESSAGE);
  }
}

export function assertCanDelete(
  actor: MediaActor,
  asset: { uploadedBy: string },
): void {
  if (!mediaActionsFor(actor, asset).canDelete) {
    throw new ForbiddenError(NOT_OWNER_MESSAGE);
  }
}
