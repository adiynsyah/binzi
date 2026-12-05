// Lesson role gate (EDITOR+) and the wording of its 403.
import { describe, expect, it } from "vitest";

import { ForbiddenError } from "@/lib/errors";

import { assertCanManageLessons } from "./policy";

describe("assertCanManageLessons", () => {
  it("rejects MEMBER with 403 naming the role ahli gizi", () => {
    const attempt = () =>
      assertCanManageLessons({ id: "u-1", role: "MEMBER" });
    expect(attempt).toThrow(ForbiddenError);
    expect(attempt).toThrow("Aksi ini memerlukan peran ahli gizi");
  });

  it("allows EDITOR and above", () => {
    for (const role of ["EDITOR", "ADMIN", "SUPER_ADMIN"] as const) {
      expect(() => assertCanManageLessons({ id: "u-1", role })).not.toThrow();
    }
  });
});
