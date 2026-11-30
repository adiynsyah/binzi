// @vitest-environment jsdom
import "../ui/test-env";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserListItemDTO, UserListPageDTO } from "@/modules/user/service";

import { userListHref } from "./user-badges";
import { UserList, courseCountLabel, loginMethodsLabel } from "./user-list";

// Card S5-06 §9 (25a/25t): filter links with counts + aria-current, the
// table row, the < 1024 card (role pill only when not Member, status pill
// only when not Aktif), the pager at the edges, the empty state, and the
// sort control keeping the other parameters.

const mockRouter = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));

beforeEach(() => vi.clearAllMocks());

// 30 Nov 2026 10.00 WIB
const NOW = new Date("2026-11-30T03:00:00Z");

function user(overrides: Partial<UserListItemDTO> = {}): UserListItemDTO {
  return {
    id: "u-1",
    name: "Rina Netral",
    email: "rina@example.com",
    role: "MEMBER",
    status: "ACTIVE",
    emailVerified: true,
    loginMethods: { password: false, google: true },
    courseCount: 2,
    completedCount: 1,
    lastActiveAt: "2026-11-30T01:12:00.000Z",
    ...overrides,
  };
}

function page(overrides: Partial<UserListPageDTO> = {}): UserListPageDTO {
  return {
    counts: { semua: 1412, member: 1408, staf: 4, belumVerifikasi: 27, nonaktif: 3, mingguIni: 38 },
    total: 3,
    page: 1,
    pageSize: 25,
    totalPages: 1,
    items: [
      user(),
      user({
        id: "u-2",
        name: "Pundra Netral",
        email: "pundra@example.com",
        role: "EDITOR",
        loginMethods: { password: true, google: false },
        courseCount: 0,
        completedCount: 0,
        lastActiveAt: null,
      }),
      user({
        id: "u-3",
        name: "Maya Netral",
        email: "maya@example.com",
        status: "SUSPENDED",
        emailVerified: false,
        loginMethods: { password: true, google: true },
        courseCount: 1,
        completedCount: 0,
        lastActiveAt: "2026-11-29T05:00:00.000Z",
      }),
    ],
    ...overrides,
  };
}

const STATE = { q: "", saring: "semua" as const, urut: "aktif" as const };

describe("UserList", () => {
  it("header: one h1, account summary with id-ID numbers, no design annotation", () => {
    render(<UserList data={page()} state={STATE} now={NOW} />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Pengguna"]);
    expect(screen.getByText("1.412 akun · 38 mendaftar minggu ini")).toBeTruthy();
    expect(screen.queryByText(/Ekspor CSV|Tambah pengguna/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/§|\([A-Z]{1,4}-[0-9]+\)/);
  });

  it("search is a GET form with the q value and hidden saring/urut", () => {
    const { container } = render(
      <UserList data={page()} state={{ q: "rina", saring: "staf", urut: "daftar" }} now={NOW} />,
    );
    const form = screen.getByRole("search") as HTMLFormElement;
    expect(form.getAttribute("method")).toBe("get");
    expect(form.getAttribute("action")).toBe("/cms/pengguna");
    const input = screen.getByLabelText("Cari pengguna") as HTMLInputElement;
    expect(input.name).toBe("q");
    expect(input.defaultValue).toBe("rina");
    expect(input.placeholder).toBe("Cari nama atau email…");
    const hidden = [...container.querySelectorAll<HTMLInputElement>("form input[type=hidden]")].map(
      (field) => [field.name, field.value],
    );
    expect(hidden).toEqual([
      ["saring", "staf"],
      ["urut", "daftar"],
    ]);
  });

  it("five filter links with counts; the active one has aria-current; links keep q + urut, drop halaman", () => {
    render(
      <UserList data={page({ page: 2, totalPages: 3 })} state={{ q: "ri", saring: "member", urut: "daftar" }} now={NOW} />,
    );
    const nav = screen.getByRole("navigation", { name: "Saring pengguna" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Semua1.412",
      "Member1.408",
      "Staf4",
      "Belum verifikasi27",
      "Nonaktif3",
    ]);
    expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([null, "page", null, null, null]);
    expect(links[2]!.getAttribute("href")).toBe("/cms/pengguna?q=ri&saring=staf&urut=daftar");
    expect(links[0]!.getAttribute("href")).toBe("/cms/pengguna?q=ri&urut=daftar");
  });

  it("table row: name links to the detail, email, pills, login method, courses, last active", () => {
    render(<UserList data={page()} state={STATE} now={NOW} />);
    const table = screen.getByRole("table");
    expect(within(table).getByText("Daftar pengguna")).toBeTruthy();
    const rows = within(table).getAllByRole("row").slice(1);
    const cells = (index: number) =>
      within(rows[index]!).getAllByRole("cell").map((cell) => cell.textContent);
    expect(cells(0)).toEqual(["RRina Netralrina@example.com", "Member", "Google", "2 · 1 selesai", "Hari ini 08.12", "Aktif"]);
    expect(cells(1)).toEqual(["PPundra Netralpundra@example.com", "Ahli gizi", "Email", "—", "—", "Aktif"]);
    expect(cells(2)).toEqual(["MMaya Netralmaya@example.com", "Member", "Email · Google", "1", "Kemarin", "Nonaktif"]);
    expect(within(rows[0]!).getByRole("link", { name: "Rina Netral" }).getAttribute("href")).toBe("/cms/pengguna/u-1");
  });

  it("cards < 1024: one link per user, role pill only when not Member, status pill only when not Aktif", () => {
    render(<UserList data={page()} state={STATE} now={NOW} />);
    const cards = screen.getAllByRole("listitem").filter((item) => item.querySelector("a[aria-label]"));
    expect(cards).toHaveLength(3);
    const [rina, pundra, maya] = cards.map((card) => card.querySelector("a")!);
    expect(rina!.getAttribute("aria-label")).toBe("Rina Netral, Member, Aktif");
    expect(rina!.getAttribute("href")).toBe("/cms/pengguna/u-1");
    expect(rina!.textContent).toBe("RRina Netralrina@example.com · Hari ini 08.12");
    expect(pundra!.textContent).toBe("PPundra NetralAhli gizipundra@example.com · —");
    expect(maya!.getAttribute("aria-label")).toBe("Maya Netral, Member, Nonaktif");
    expect(maya!.textContent).toBe("MMaya Netralmaya@example.com · KemarinNonaktif");
  });

  it("pager: range text, edges are aria-disabled without href, middle pages link with halaman", () => {
    const { unmount } = render(<UserList data={page({ total: 3 })} state={STATE} now={NOW} />);
    expect(screen.getByText("1–3 dari 3")).toBeTruthy();
    for (const name of ["← Sebelumnya", "Berikutnya →"]) {
      const control = screen.getByRole("link", { name });
      expect(control.getAttribute("aria-disabled")).toBe("true");
      expect(control.hasAttribute("href")).toBe(false);
    }
    unmount();

    render(
      <UserList
        data={page({ total: 1412, page: 2, totalPages: 57 })}
        state={{ q: "a", saring: "semua", urut: "aktif" }}
        now={NOW}
      />,
    );
    expect(screen.getByText("26–28 dari 1.412")).toBeTruthy();
    expect(screen.getByRole("link", { name: "← Sebelumnya" }).getAttribute("href")).toBe("/cms/pengguna?q=a");
    expect(screen.getByRole("link", { name: "Berikutnya →" }).getAttribute("href")).toBe(
      "/cms/pengguna?q=a&halaman=3",
    );
  });

  it("empty: the no-match copy, plus 'Hapus pencarian' only when q is set", () => {
    const empty = page({ items: [], total: 0 });
    const { unmount } = render(<UserList data={empty} state={{ ...STATE, q: "zz", saring: "staf" }} now={NOW} />);
    expect(screen.getByText("Tidak ada pengguna yang cocok.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Hapus pencarian" }).getAttribute("href")).toBe(
      "/cms/pengguna?saring=staf",
    );
    expect(screen.queryByRole("table")).toBeNull();
    unmount();
    render(<UserList data={empty} state={STATE} now={NOW} />);
    expect(screen.queryByRole("link", { name: "Hapus pencarian" })).toBeNull();
  });

  it("Urut select pushes the URL with the other parameters kept and halaman dropped", () => {
    render(<UserList data={page({ page: 3 })} state={{ q: "ri", saring: "staf", urut: "aktif" }} now={NOW} />);
    const select = screen.getByLabelText("Urut") as HTMLSelectElement;
    expect([...select.options].map((option) => option.textContent)).toEqual(["Terakhir aktif", "Terbaru mendaftar"]);
    fireEvent.change(select, { target: { value: "daftar" } });
    expect(mockRouter.push).toHaveBeenCalledWith("/cms/pengguna?q=ri&saring=staf&urut=daftar");
  });
});

describe("list helpers", () => {
  it("loginMethodsLabel / courseCountLabel / userListHref", () => {
    expect(loginMethodsLabel({ password: true, google: false })).toBe("Email");
    expect(loginMethodsLabel({ password: false, google: true })).toBe("Google");
    expect(loginMethodsLabel({ password: true, google: true })).toBe("Email · Google");
    expect(courseCountLabel({ role: "MEMBER", courseCount: 0, completedCount: 0 })).toBe("0");
    expect(courseCountLabel({ role: "ADMIN", courseCount: 0, completedCount: 0 })).toBe("—");
    expect(courseCountLabel({ role: "EDITOR", courseCount: 1, completedCount: 0 })).toBe("1");
    expect(courseCountLabel({ role: "MEMBER", courseCount: 3, completedCount: 3 })).toBe("3 · 3 selesai");
    expect(userListHref({ q: "", saring: "semua", urut: "aktif" })).toBe("/cms/pengguna");
    expect(userListHref({ q: "a b&c", saring: "semua", urut: "aktif" }, 2)).toBe("/cms/pengguna?q=a+b%26c&halaman=2");
  });
});
