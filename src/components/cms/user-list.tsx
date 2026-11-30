/*
 * /cms/pengguna list body (card S5-06 §9, screens 25a + 25t). Server
 * component — only the "Urut" control is a client island. The URL is the
 * contract: the search form is a plain GET, the filters and the pager are
 * links, so every state is shareable and works without JavaScript.
 *
 * ≥ 1024 a <table> (column widths from 25a.html); < 1024 one link per
 * user as a card (25t: role pill only when not Member, status pill only
 * when not Aktif). Both exist in the DOM; CSS shows one.
 */
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId } from "react";

import { CMS_HEADING_CLASS } from "@/components/cms/cms-pages";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { formatWibActivity } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { USER_ROLE_LABELS } from "@/modules/user/schema";
import type { UserListItemDTO, UserListPageDTO } from "@/modules/user/service";

import {
  RolePill,
  StatusPill,
  USER_STATUS_LABELS,
  type UserListLinkState,
  userListHref,
  userStatusKind,
} from "./user-badges";
import { UserSortSelect } from "./user-sort-select";

const FILTERS = [
  { value: "semua", label: "Semua", countKey: "semua" },
  { value: "member", label: "Member", countKey: "member" },
  { value: "staf", label: "Staf", countKey: "staf" },
  { value: "belum-verifikasi", label: "Belum verifikasi", countKey: "belumVerifikasi" },
  { value: "nonaktif", label: "Nonaktif", countKey: "nonaktif" },
] as const;

const NUMBER = new Intl.NumberFormat("id-ID");

const HEAD_CELL =
  "px-4 py-3 text-left font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-text-subtle";

/** "Email" / "Google" / "Email · Google" (proposal). */
export function loginMethodsLabel(methods: UserListItemDTO["loginMethods"]): string {
  if (methods.password && methods.google) return "Email · Google";
  if (methods.google) return "Google";
  return "Email";
}

/** "{n} · {m} selesai", "{n}" when nothing is finished, "—" for staff
 *  without a course. */
export function courseCountLabel(user: Pick<UserListItemDTO, "role" | "courseCount" | "completedCount">): string {
  if (user.courseCount === 0 && user.role !== "MEMBER") return "—";
  if (user.completedCount > 0) return `${user.courseCount} · ${user.completedCount} selesai`;
  return String(user.courseCount);
}

function lastActiveLabel(value: string | null, now: Date): string {
  return value === null ? "—" : formatWibActivity(new Date(value), now);
}

function PagerLink({ href, children }: { href: string | null; children: string }) {
  const base =
    "inline-flex min-h-(--height-touch-min) items-center rounded-control border px-4 text-sm font-bold";
  if (href === null) {
    return (
      <span
        role="link"
        aria-disabled="true"
        className={cn(base, "border-border bg-surface text-text-subtle")}
      >
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={cn(base, "border-border-strong bg-surface text-text hover:bg-fill")}>
      {children}
    </Link>
  );
}

export function UserList({
  data,
  state,
  now = new Date(),
}: {
  data: UserListPageDTO;
  state: UserListLinkState;
  now?: Date;
}) {
  const searchId = useId();
  const first = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const last = (data.page - 1) * data.pageSize + data.items.length;
  const prevHref = data.page > 1 ? userListHref(state, data.page - 1) : null;
  const nextHref = data.page < data.totalPages ? userListHref(state, data.page + 1) : null;

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className={CMS_HEADING_CLASS}>Pengguna</h1>
          <p className="mt-1 text-[15px] text-text-muted">
            {NUMBER.format(data.counts.semua)} akun · {NUMBER.format(data.counts.mingguIni)} mendaftar
            minggu ini
          </p>
        </div>
        <form role="search" method="get" action="/cms/pengguna" className="w-full lg:max-w-[370px]">
          <label htmlFor={searchId} className="sr-only">
            Cari pengguna
          </label>
          <Input
            id={searchId}
            type="search"
            name="q"
            defaultValue={state.q}
            maxLength={100}
            placeholder="Cari nama atau email…"
          />
          {state.saring !== "semua" ? <input type="hidden" name="saring" value={state.saring} /> : null}
          {state.urut !== "aktif" ? <input type="hidden" name="urut" value={state.urut} /> : null}
        </form>
      </div>

      {/* Urut gets its own row below 1024 (owner review 3): sharing the row
          from 640 pushed "Nonaktif" out of view at 768. */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Saring pengguna" className="min-w-0 overflow-x-auto">
          <ul className="flex gap-2 pb-1">
            {FILTERS.map((filter) => {
              const active = state.saring === filter.value;
              return (
                <li key={filter.value} className="shrink-0">
                  <Link
                    href={userListHref({ ...state, saring: filter.value })}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-(--height-touch-min) items-center gap-2 rounded-pill border px-4 text-sm font-bold whitespace-nowrap",
                      active
                        ? "border-text bg-text text-surface"
                        : "border-border-strong bg-surface text-text hover:bg-fill",
                    )}
                  >
                    {filter.label}
                    <span className={cn("font-mono text-xs font-medium", active ? "text-surface" : "text-text-meta")}>
                      {NUMBER.format(data.counts[filter.countKey])}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <UserSortSelect state={state} />
      </div>

      {data.items.length === 0 ? (
        <div className="mt-4 rounded-card border border-border bg-surface p-6">
          <p className="font-bold text-text">Tidak ada pengguna yang cocok.</p>
          {state.q !== "" ? (
            <Link
              href={userListHref({ ...state, q: "" })}
              className="mt-2 inline-flex min-h-(--height-touch-min) items-center text-sm font-bold text-primary-deep underline underline-offset-2"
            >
              Hapus pencarian
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-4 hidden overflow-hidden rounded-card border border-border bg-surface lg:block">
            <table className="w-full table-fixed">
              <caption className="sr-only">Daftar pengguna</caption>
              <colgroup>
                <col />
                <col className="w-[104px]" />
                <col className="w-[86px]" />
                <col className="w-[96px]" />
                <col className="w-[118px]" />
                <col className="w-[150px]" />
              </colgroup>
              <thead className="border-b border-border bg-surface-2">
                <tr>
                  {["Pengguna", "Peran", "Masuk via", "Kursus", "Terakhir aktif", "Status"].map((heading) => (
                    <th key={heading} scope="col" className={HEAD_CELL}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id} className="border-b border-border-soft last:border-b-0 hover:bg-fill">
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={user.name} size="sm" aria-hidden className="size-9 shrink-0" />
                        <div className="min-w-0">
                          <Link
                            href={`/cms/pengguna/${user.id}`}
                            prefetch={false}
                            className="wrap-anywhere font-bold text-text hover:underline"
                          >
                            {user.name}
                          </Link>
                          <p className="wrap-anywhere text-sm text-text-meta">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RolePill role={user.role} />
                    </td>
                    <td className="px-4 py-3 text-sm text-text-body">{loginMethodsLabel(user.loginMethods)}</td>
                    <td className="px-4 py-3 font-mono text-sm text-text">{courseCountLabel(user)}</td>
                    <td className="px-4 py-3 text-sm text-text-body">{lastActiveLabel(user.lastActiveAt, now)}</td>
                    <td className="px-4 py-3">
                      <StatusPill kind={userStatusKind(user)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-4 space-y-3 lg:hidden">
            {data.items.map((user) => {
              const kind = userStatusKind(user);
              return (
                <li key={user.id}>
                  <Link
                    href={`/cms/pengguna/${user.id}`}
                    prefetch={false}
                    aria-label={`${user.name}, ${USER_ROLE_LABELS[user.role]}, ${USER_STATUS_LABELS[kind]}`}
                    className="flex min-h-(--height-touch-min) items-center gap-3 rounded-card border border-border bg-surface p-4 hover:bg-fill"
                  >
                    <Avatar name={user.name} size="sm" aria-hidden className="size-9 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="wrap-anywhere min-w-0 font-bold text-text">{user.name}</span>
                        {user.role !== "MEMBER" ? <RolePill role={user.role} /> : null}
                      </div>
                      <p className="wrap-anywhere text-sm text-text-meta">
                        {user.email} · {lastActiveLabel(user.lastActiveAt, now)}
                      </p>
                    </div>
                    {kind !== "aktif" ? <StatusPill kind={kind} /> : null}
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-muted">
          {data.total === 0
            ? "0 dari 0"
            : `${NUMBER.format(first)}–${NUMBER.format(last)} dari ${NUMBER.format(data.total)}`}
        </p>
        <nav aria-label="Halaman daftar pengguna" className="flex gap-2">
          <PagerLink href={prevHref}>← Sebelumnya</PagerLink>
          <PagerLink href={nextHref}>Berikutnya →</PagerLink>
        </nav>
      </div>
    </div>
  );
}
