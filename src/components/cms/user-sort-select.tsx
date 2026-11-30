"use client";

/*
 * "Urut" control of /cms/pengguna (card S5-06 §9). A change navigates to
 * the same list with the other parameters kept and `halaman` dropped —
 * the server renders the result (the URL is the contract).
 */
import { useRouter } from "next/navigation";
import { useId } from "react";

import { userListHref, type UserListLinkState } from "./user-badges";

export function UserSortSelect({ state }: { state: UserListLinkState }) {
  const router = useRouter();
  const id = useId();
  return (
    <div className="flex shrink-0 items-center gap-2">
      <label htmlFor={id} className="text-sm text-text-muted">
        Urut
      </label>
      <select
        id={id}
        value={state.urut}
        onChange={(event) =>
          router.push(
            userListHref({ ...state, urut: event.target.value === "daftar" ? "daftar" : "aktif" }),
          )
        }
        className="min-h-(--height-touch-min) rounded-control border border-border-strong bg-surface px-3 text-sm font-bold text-text"
      >
        <option value="aktif">Terakhir aktif</option>
        <option value="daftar">Terbaru mendaftar</option>
      </select>
    </div>
  );
}
