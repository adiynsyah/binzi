// @vitest-environment jsdom
import "../ui/test-env";

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserCapabilitiesDTO } from "@/modules/user/service";

import {
  ChangeRoleButton,
  UserAdminActionButtons,
  UserAdminProvider,
  UserAdminResultBanner,
  type AdminTarget,
} from "./user-admin-dialogs";

// Card S5-06 §11 (25c, 25d): staff radios disabled for an unverified
// target, same role → group error without fetch, empty reason → 25d copy
// without fetch, success → refresh + banner + empty form on reopen, a
// manual close also empties the form, 409 → banner inside the dialog,
// focus back to the opener — or to the h1 when the opener is gone.

const mockRouter = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
});

const REASON = "Alasan admin yang cukup panjang.";

const CAPS: UserCapabilitiesDTO = {
  changeRole: true,
  suspend: true,
  reactivate: false,
  revokeSessions: true,
  locked: null,
};

function target(overrides: Partial<AdminTarget> = {}): AdminTarget {
  return {
    id: "u-sari",
    name: "Sari Netral",
    email: "sari@example.com",
    role: "MEMBER",
    emailVerified: true,
    activeSessionCount: 2,
    capabilities: CAPS,
    ...overrides,
  };
}

function Harness({ user }: { user: AdminTarget }) {
  return (
    <UserAdminProvider user={user} headingId="judul">
      <h1 id="judul" tabIndex={-1}>
        {user.name}
      </h1>
      <UserAdminActionButtons />
      <ChangeRoleButton viewerIsSuperAdmin />
      <UserAdminResultBanner />
    </UserAdminProvider>
  );
}

function ok(data: unknown): Response {
  return new Response(JSON.stringify({ data }), { status: 200 });
}

function failure(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: { message } }), { status });
}

const dialog = () => screen.getByRole("dialog");
const reasonBox = () => within(dialog()).getByLabelText(/Alasan/) as HTMLTextAreaElement;

describe("Ubah peran (25c)", () => {
  it("eyebrow, title, four role cards with descriptions; SAAT INI on the current role; consequence box per choice", () => {
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    expect(within(dialog()).getByText("Ubah peran · Sari Netral")).toBeTruthy();
    expect(within(dialog()).getByRole("heading", { name: "Pilih peran baru" })).toBeTruthy();
    const radios = within(dialog()).getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((radio) => radio.value)).toEqual(["MEMBER", "EDITOR", "ADMIN", "SUPER_ADMIN"]);
    expect(radios[0]!.closest("label")!.textContent).toBe(
      "MemberSaat iniBelajar, mengerjakan quiz, melihat Nilai Saya.",
    );
    expect(within(dialog()).getByText(/Sesi member berlaku 30 hari\./)).toBeTruthy();
    fireEvent.click(radios[1]!);
    expect(within(dialog()).getByText(/Sesi staf berlaku 8 jam, bukan 30 hari\./).textContent).toBe(
      "Setelah disimpan: Sari keluar dari semua perangkat dan harus masuk lagi. Sesi staf berlaku 8 jam, bukan 30 hari.",
    );
    expect(within(dialog()).getByRole("button", { name: "Jadikan Ahli gizi" })).toBeTruthy();
    expect(within(dialog()).getByText("Tercatat di audit log")).toBeTruthy();
    expect(dialog().textContent).not.toMatch(/AUTH-07|email pemberitahuan|§/);
  });

  it("unverified target: the three staff radios are disabled, with the reason written above", () => {
    render(<Harness user={target({ emailVerified: false })} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    const radios = within(dialog()).getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((radio) => radio.disabled)).toEqual([false, true, true, true]);
    expect(
      within(dialog()).getByText(
        "Email Sari belum terverifikasi — peran staf bisa diberikan setelah ia memverifikasi email.",
      ),
    ).toBeTruthy();
  });

  it("same role → the group error, no fetch", async () => {
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Jadikan Member" }));
    expect(await within(dialog()).findByText("Pilih peran yang berbeda dari peran saat ini.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("success → POST body, refresh, banner; reopened after the refresh it starts from the NEW role", async () => {
    fetchMock.mockResolvedValue(ok({ role: "EDITOR" }));
    const { rerender } = render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    fireEvent.click(within(dialog()).getAllByRole("radio")[1]!);
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Jadikan Ahli gizi" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetchMock).toHaveBeenCalledWith("/api/cms/users/u-sari/role", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role: "EDITOR", reason: REASON }),
    });
    expect(mockRouter.refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Peran diubah.")).toBeTruthy();

    // router.refresh() lands: the target is an Ahli gizi now.
    act(() => {
      rerender(<Harness user={target({ role: "EDITOR" })} />);
    });
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    const radios = within(dialog()).getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((radio) => radio.checked)).toEqual([false, true, false, false]);
    expect(radios[1]!.closest("label")!.textContent).toContain("Saat ini");
    expect(radios[0]!.closest("label")!.textContent).not.toContain("Saat ini");
    expect(reasonBox().value).toBe("");
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Jadikan Ahli gizi" }));
    expect(await within(dialog()).findByText("Pilih peran yang berbeda dari peran saat ini.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("409 → the server's message in a banner INSIDE the dialog; the dialog stays", async () => {
    fetchMock.mockResolvedValue(failure(409, "Email pengguna ini belum terverifikasi."));
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    fireEvent.click(within(dialog()).getAllByRole("radio")[2]!);
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Jadikan Admin" }));
    expect(await within(dialog()).findByText("Email pengguna ini belum terverifikasi.")).toBeTruthy();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });

  it("401 → the session-ended copy; 500 → generic", async () => {
    fetchMock.mockResolvedValueOnce(failure(401, "x")).mockResolvedValueOnce(failure(500, "rahasia"));
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah peran" }));
    fireEvent.click(within(dialog()).getAllByRole("radio")[1]!);
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Jadikan Ahli gizi" }));
    expect(
      await within(dialog()).findByText("Sesi Anda berakhir. Muat ulang halaman untuk masuk lagi."),
    ).toBeTruthy();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Jadikan Ahli gizi" }));
    expect(await within(dialog()).findByText("Terjadi kesalahan. Coba lagi.")).toBeTruthy();
    expect(dialog().textContent).not.toContain("rahasia");
  });
});

describe("Nonaktifkan (25d)", () => {
  it("copy: eyebrow, title, three rows with the session count, footer note", () => {
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    expect(within(dialog()).getByRole("heading", { name: "Nonaktifkan Sari Netral?" })).toBeTruthy();
    expect(within(dialog()).getByText("Nonaktifkan akun")).toBeTruthy();
    expect(within(dialog()).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Tidak bisa masuk, dan langsung keluar dari 2 perangkat",
      "Progress, nilai, dan badge Lulus tetap tersimpan",
      "Bisa diaktifkan kembali kapan saja — tidak ada yang hilang",
    ]);
    expect(reasonBox().placeholder).toBe("Mis. penyalahgunaan akun, permintaan pemilik akun…");
    expect(within(dialog()).getByText("Bukan penghapusan — hapus akun hanya bisa oleh pemiliknya")).toBeTruthy();
  });

  it("0 sessions → the 'sampai diaktifkan kembali' row", () => {
    render(<Harness user={target({ activeSessionCount: 0 })} />);
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    expect(within(dialog()).getByText("Tidak bisa masuk sampai diaktifkan kembali")).toBeTruthy();
  });

  it("empty reason → 'Isi alasan untuk melanjutkan.' without fetch", async () => {
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    fireEvent.click(within(dialog()).getByRole("button", { name: "Nonaktifkan" }));
    expect(await within(dialog()).findByText("Isi alasan untuk melanjutkan.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a MANUAL close empties the form for the next open", async () => {
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    fireEvent.change(reasonBox(), { target: { value: "Ketikan yang ditinggal" } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Batal" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    expect(reasonBox().value).toBe("");

    fireEvent.change(reasonBox(), { target: { value: "Ketikan kedua" } });
    fireEvent.keyDown(dialog(), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    expect(reasonBox().value).toBe("");
  });

  it("success: focus goes to the h1 once the refreshed props drop the opener (Nonaktifkan → Aktifkan kembali)", async () => {
    fetchMock.mockResolvedValue(ok({ status: "SUSPENDED" }));
    const { rerender } = render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nonaktifkan" }));
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body as string)).toEqual({
      status: "SUSPENDED",
      reason: REASON,
    });
    expect(screen.getByText("Akun dinonaktifkan.")).toBeTruthy();

    // router.refresh() lands: the server now offers "Aktifkan kembali".
    act(() => {
      rerender(
        <Harness
          user={target({
            activeSessionCount: 0,
            capabilities: { ...CAPS, suspend: false, reactivate: true, revokeSessions: false },
          })}
        />,
      );
    });
    await waitFor(() => expect(document.activeElement?.id).toBe("judul"));
    expect(screen.getByRole("button", { name: "Aktifkan kembali" })).toBeTruthy();
  });

  it("cancel returns focus to the opener while it is still connected", async () => {
    render(<Harness user={target()} />);
    const opener = screen.getByRole("button", { name: "Nonaktifkan" });
    fireEvent.click(opener);
    fireEvent.click(within(dialog()).getByRole("button", { name: "Batal" }));
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});

describe("Aktifkan kembali + Keluarkan", () => {
  it("reactivate posts ACTIVE with the reason and shows its banner", async () => {
    fetchMock.mockResolvedValue(ok({ status: "ACTIVE" }));
    render(
      <Harness
        user={target({ capabilities: { ...CAPS, suspend: false, reactivate: true, revokeSessions: false } })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Aktifkan kembali" }));
    expect(
      within(dialog()).getByText("Sari bisa masuk lagi dengan akun yang sama. Progress dan nilainya tidak berubah."),
    ).toBeTruthy();
    fireEvent.change(reasonBox(), { target: { value: REASON } });
    fireEvent.click(within(dialog()).getByRole("button", { name: "Aktifkan kembali" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body as string)).toEqual({ status: "ACTIVE", reason: REASON });
    expect(screen.getByText("Akun diaktifkan kembali.")).toBeTruthy();
  });

  it("revoke: no reason, DELETE, banner with the server's count", async () => {
    fetchMock.mockResolvedValue(ok({ revoked: 2 }));
    render(<Harness user={target()} />);
    fireEvent.click(screen.getByRole("button", { name: "Keluarkan dari semua perangkat" }));
    expect(within(dialog()).getByRole("heading", { name: "Keluarkan Sari Netral dari semua perangkat?" })).toBeTruthy();
    expect(
      within(dialog()).getByText("2 sesi aktif akan berakhir. Sari tetap bisa masuk lagi kapan saja."),
    ).toBeTruthy();
    expect(within(dialog()).queryByLabelText(/Alasan/)).toBeNull();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Keluarkan" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetchMock).toHaveBeenCalledWith("/api/cms/users/u-sari/sessions", { method: "DELETE" });
    expect(screen.getByText("2 sesi diakhiri.")).toBeTruthy();
    expect(mockRouter.refresh).toHaveBeenCalledTimes(1);
  });
});
