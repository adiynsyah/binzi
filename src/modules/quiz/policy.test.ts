// Quiz role gate (EDITOR+) and the wording of its 403.
import { describe, expect, it } from "vitest";

import { ForbiddenError } from "@/lib/errors";

import { assertCanManageQuizzes } from "./policy";

describe("assertCanManageQuizzes", () => {
  it("rejects MEMBER with 403 naming the role ahli gizi", () => {
    const attempt = () => assertCanManageQuizzes({ id: "u-1", role: "MEMBER" });
    expect(attempt).toThrow(ForbiddenError);
    expect(attempt).toThrow("Aksi ini memerlukan peran ahli gizi");
  });

  it("allows EDITOR and above", () => {
    for (const role of ["EDITOR", "ADMIN", "SUPER_ADMIN"] as const) {
      expect(() => assertCanManageQuizzes({ id: "u-1", role })).not.toThrow();
    }
  });
});
