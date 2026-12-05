// Proves the input contracts are strict (A-08): privileged keys (role,
// status, email) and image are rejected instead of silently stripped, and
// pagination input is bounded. Card S5-06 replaced the old `listUsersInput`
// ({ page }) with the /cms/pengguna URL contract `listUsersQuery` and added
// the admin-action contracts.
import { describe, expect, it } from "vitest";

import { userRoleEnum } from "@/db/schema";

import {
  USER_ID_PATTERN,
  USER_ROLES,
  changeRoleInput,
  getUserInput,
  listUsersQuery,
  reasonField,
  roleRequiredMessage,
  setStatusInput,
  updateNameInput,
  updateProfileInput,
  userIdInput,
} from "./schema";

const validUserId = { userId: "usr_123" };

describe("getUserInput", () => {
  it("accepts a non-empty id and rejects an empty one", () => {
    expect(getUserInput.parse(validUserId)).toEqual(validUserId);
    expect(getUserInput.safeParse({ userId: "" }).success).toBe(false);
  });
});

describe("updateProfileInput", () => {
  const valid = { ...validUserId, name: "Sinta Contoh" };

  it("accepts name with optional phone", () => {
    expect(updateProfileInput.parse(valid)).toEqual({
      ...valid,
      phone: undefined,
    });
    expect(
      updateProfileInput.parse({ ...valid, phone: "+62812345678" }),
    ).toEqual({ ...valid, phone: "+62812345678" });
    expect(updateProfileInput.parse({ ...valid, phone: null })).toEqual({
      ...valid,
      phone: null,
    });
  });

  it("rejects an invalid phone and a blank name", () => {
    expect(
      updateProfileInput.safeParse({ ...valid, phone: "ABC-SECRET" }).success,
    ).toBe(false);
    expect(
      updateProfileInput.safeParse({ ...valid, name: "   " }).success,
    ).toBe(false);
  });

  it("allows up to 128 name characters, rejects 129 (card S5-05)", () => {
    // The shared name field moved 100 → 128 with the /profil form; the old
    // bound is pinned here so a silent revert cannot pass.
    expect(
      updateProfileInput.parse({ ...valid, name: "a".repeat(128) }).name,
    ).toBe("a".repeat(128));
    expect(
      updateProfileInput.safeParse({ ...valid, name: "a".repeat(129) })
        .success,
    ).toBe(false);
  });

  it("rejects privileged and uncontracted keys (strict)", () => {
    for (const extra of [
      { role: "ADMIN" },
      { status: "SUSPENDED" },
      { email: "hacker@example.test" },
      { image: "https://evil.test/x.png" },
    ]) {
      const result = updateProfileInput.safeParse({ ...valid, ...extra });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((i) => i.code === "unrecognized_keys"))
          .toBe(true);
      }
    }
  });
});

describe("updateNameInput (card S5-05)", () => {
  it("trims and accepts a 1–128 character name", () => {
    expect(updateNameInput.parse({ name: "  Sinta Contoh  " })).toEqual({
      name: "Sinta Contoh",
    });
    expect(updateNameInput.parse({ name: "a".repeat(128) })).toEqual({
      name: "a".repeat(128),
    });
  });

  it("rejects blank, 129-character, and missing names", () => {
    expect(updateNameInput.safeParse({ name: "" }).success).toBe(false);
    expect(updateNameInput.safeParse({ name: "   " }).success).toBe(false);
    expect(
      updateNameInput.safeParse({ name: "a".repeat(129) }).success,
    ).toBe(false);
    expect(updateNameInput.safeParse({}).success).toBe(false);
  });

  it("rejects every other key — there is no userId to choose (strict)", () => {
    // The /profil route writes to the SESSION user's id; a payload carrying
    // userId (someone else's), phone, or any privileged key is rejected,
    // never silently stripped.
    for (const extra of [
      { userId: "usr_lain" },
      { phone: "+62812345678" },
      { role: "ADMIN" },
      { email: "hacker@example.test" },
      { image: "https://evil.test/x.png" },
    ]) {
      const result = updateNameInput.safeParse({
        name: "Sinta Contoh",
        ...extra,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(
          result.error.issues.some((i) => i.code === "unrecognized_keys"),
        ).toBe(true);
      }
    }
  });
});

describe("listUsersQuery (card S5-06, replaces listUsersInput)", () => {
  it("defaults everything for an empty URL", () => {
    expect(listUsersQuery.parse({})).toEqual({
      q: "",
      saring: "semua",
      urut: "aktif",
      halaman: 1,
    });
  });

  it("reads valid values, trims q, cuts it at 100, coerces halaman", () => {
    expect(
      listUsersQuery.parse({
        q: "  rina  ",
        saring: "belum-verifikasi",
        urut: "daftar",
        halaman: "3",
      }),
    ).toEqual({ q: "rina", saring: "belum-verifikasi", urut: "daftar", halaman: 3 });
    expect(listUsersQuery.parse({ q: "x".repeat(150) }).q).toHaveLength(100);
  });

  it("falls back to defaults for broken or unknown values — never throws", () => {
    for (const raw of [
      { saring: "admin", urut: "nama", halaman: "0" },
      { halaman: "-2" },
      { halaman: "abc" },
      { halaman: "1.5" },
      { halaman: "99999999999999999999" },
      { q: 42, saring: 7, urut: null },
    ]) {
      const parsed = listUsersQuery.parse(raw);
      expect(parsed.halaman).toBe(1);
      expect(parsed.saring).toBe("semua");
      expect(parsed.urut).toBe("aktif");
    }
    expect(listUsersQuery.parse({ q: 42 }).q).toBe("");
  });

  it("takes the first value of a repeated parameter and ignores other keys", () => {
    expect(
      listUsersQuery.parse({
        q: ["satu", "dua"],
        saring: ["staf", "member"],
        halaman: ["2", "5"],
        pageSize: "9999",
      }),
    ).toEqual({ q: "satu", saring: "staf", urut: "aktif", halaman: 2 });
  });
});

describe("USER_ROLES / USER_ID_PATTERN", () => {
  it("USER_ROLES equals the DB enum", () => {
    expect([...USER_ROLES]).toEqual([...userRoleEnum.enumValues]);
  });

  it("accepts Better Auth ids and UUIDs, rejects anything else", () => {
    for (const ok of ["Abc_123-xyz", "8f3c6a2e-1b4d-4c9a-9e7f-0a1b2c3d4e5f", "a"]) {
      expect(USER_ID_PATTERN.test(ok), ok).toBe(true);
    }
    for (const bad of ["", "a b", "../x", "a/b", "x".repeat(65), "ä"]) {
      expect(USER_ID_PATTERN.test(bad), bad).toBe(false);
    }
    expect(userIdInput.safeParse({ userId: "a/b" }).success).toBe(false);
    expect(userIdInput.safeParse({ userId: "abc", x: 1 }).success).toBe(false);
  });
});

describe("reasonField + admin action contracts", () => {
  it("trims, then empty → 'Isi alasan…', short → min 10, long → max 1000", () => {
    const empty = reasonField.safeParse("   ");
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe("Isi alasan untuk melanjutkan.");
    }
    const short = reasonField.safeParse("pendek");
    expect(short.success).toBe(false);
    if (!short.success) {
      expect(short.error.issues[0]?.message).toBe("Alasan minimal 10 karakter.");
    }
    const long = reasonField.safeParse("a".repeat(1001));
    expect(long.success).toBe(false);
    if (!long.success) {
      expect(long.error.issues[0]?.message).toBe("Maksimal 1000 karakter.");
    }
    expect(reasonField.parse("  sepuluh ka  ")).toBe("sepuluh ka");
    expect(reasonField.parse("a".repeat(1000))).toHaveLength(1000);
  });

  it("changeRoleInput / setStatusInput are strict and enumerate their values", () => {
    const reason = "Alasan yang cukup panjang.";
    expect(changeRoleInput.parse({ role: "EDITOR", reason })).toEqual({
      role: "EDITOR",
      reason,
    });
    expect(changeRoleInput.safeParse({ role: "GUEST", reason }).success).toBe(false);
    expect(
      changeRoleInput.safeParse({ role: "EDITOR", reason, userId: "x" }).success,
    ).toBe(false);
    expect(setStatusInput.parse({ status: "SUSPENDED", reason }).status).toBe(
      "SUSPENDED",
    );
    expect(setStatusInput.safeParse({ status: "DELETED", reason }).success).toBe(
      false,
    );
  });
});

describe("roleRequiredMessage", () => {
  it("is lower-cased; only EDITOR reads ahli gizi", () => {
    expect(roleRequiredMessage("EDITOR")).toBe(
      "Aksi ini memerlukan peran ahli gizi",
    );
    expect(roleRequiredMessage("MEMBER")).toBe(
      "Aksi ini memerlukan peran member",
    );
    expect(roleRequiredMessage("ADMIN")).toBe("Aksi ini memerlukan peran admin");
    expect(roleRequiredMessage("SUPER_ADMIN")).toBe(
      "Aksi ini memerlukan peran super admin",
    );
  });
});
