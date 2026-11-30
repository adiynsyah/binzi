"use client";

/*
 * Admin actions of /cms/pengguna/[id] (card S5-06 §11, screens 25b–25d).
 * One provider owns the open dialog, the success banner, and focus; the
 * server-rendered detail places the pieces where the design wants them:
 * - <UserAdminActionButtons/> — the top row (Keluarkan / Nonaktifkan /
 *   Aktifkan kembali), from `capabilities` only;
 * - <ChangeRoleButton/> — inside the Peran box (SUPER_ADMIN);
 * - <UserAdminResultBanner/> — under the head.
 * The server is the guard (every action re-checks in its transaction);
 * these only decide what to offer.
 *
 * Focus (STATUS 8 Nov no. 7): dialogs are opened through state, so every
 * close prevents Radix's auto-focus and moves focus itself — to the
 * opener while it is still connected, otherwise to the page h1. After a
 * success the move waits for the refreshed props (the refresh can remove
 * the opener: Nonaktifkan → Aktifkan kembali).
 *
 * Forms: react-hook-form + the server's own Zod contracts; reset() on
 * success AND on every close (STATUS 22 Nov sore no. 4).
 */
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Check, Lock, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import type { z } from "zod";

import { firstNameOf } from "@/components/shared/member-user";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  USER_ROLES,
  USER_ROLE_DESCRIPTIONS,
  USER_ROLE_LABELS,
  changeRoleInput,
  setStatusInput,
  type ChangeRoleInput,
  type SetStatusInput,
  type UserRoleValue,
} from "@/modules/user/schema";
import type { UserCapabilitiesDTO } from "@/modules/user/service";

const SESSION_ENDED_MESSAGE = "Sesi Anda berakhir. Muat ulang halaman untuk masuk lagi.";
const GENERIC_MESSAGE = "Terjadi kesalahan. Coba lagi.";
const SAME_ROLE_MESSAGE = "Pilih peran yang berbeda dari peran saat ini.";

export type AdminTarget = {
  id: string;
  name: string;
  email: string;
  role: UserRoleValue;
  emailVerified: boolean;
  activeSessionCount: number;
  capabilities: UserCapabilitiesDTO;
};

type DialogKind = "role" | "suspend" | "reactivate" | "revoke";

type Ctx = {
  user: AdminTarget;
  headingId: string;
  open: (kind: DialogKind, opener: HTMLElement | null) => void;
  banner: string | null;
  clearBanner: () => void;
};

const AdminContext = createContext<Ctx | null>(null);

function useAdmin(): Ctx {
  const value = useContext(AdminContext);
  if (value === null) throw new Error("UserAdmin pieces need <UserAdminProvider>");
  return value;
}

/** First name for the dialogs' sentences; the full name when it has none. */
function firstOf(name: string): string {
  return firstNameOf(name) || name;
}

async function serverMessage(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { error?: { message?: unknown } };
    return typeof body.error?.message === "string" ? body.error.message : null;
  } catch {
    return null;
  }
}

/** The §11 error table: 409/403 → the server's message (in the dialog),
 *  401 → the session-ended copy, anything else → generic. */
async function errorFor(response: Response): Promise<string> {
  if (response.status === 409 || response.status === 403) {
    return (await serverMessage(response)) ?? GENERIC_MESSAGE;
  }
  if (response.status === 401) return SESSION_ENDED_MESSAGE;
  return GENERIC_MESSAGE;
}

export function UserAdminProvider({
  user,
  headingId,
  children,
}: {
  user: AdminTarget;
  headingId: string;
  children: ReactNode;
}) {
  const [openKind, setOpenKind] = useState<DialogKind | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const focusAfterRefresh = useRef(false);

  function focusReturn(): void {
    const target = opener.current;
    if (target && target.isConnected) {
      target.focus();
      return;
    }
    document.getElementById(headingId)?.focus();
  }

  // The refreshed props have landed: finish the deferred focus move.
  useEffect(() => {
    if (!focusAfterRefresh.current) return;
    focusAfterRefresh.current = false;
    focusReturn();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per refreshed user
  }, [user]);

  const ctx: Ctx = {
    user,
    headingId,
    open: (kind, element) => {
      opener.current = element;
      setBanner(null);
      setOpenKind(kind);
    },
    banner,
    clearBanner: () => setBanner(null),
  };

  function handleCloseAutoFocus(event: Event): void {
    event.preventDefault();
    if (!focusAfterRefresh.current) focusReturn();
  }

  function handleSuccess(message: string): void {
    focusAfterRefresh.current = true;
    setBanner(message);
    setOpenKind(null);
  }

  function handleClose(): void {
    setOpenKind(null);
  }

  return (
    <AdminContext.Provider value={ctx}>
      {children}
      <ChangeRoleDialog
        user={user}
        open={openKind === "role"}
        onClose={handleClose}
        onCloseAutoFocus={handleCloseAutoFocus}
        onSuccess={handleSuccess}
      />
      <SuspendDialog
        user={user}
        open={openKind === "suspend"}
        onClose={handleClose}
        onCloseAutoFocus={handleCloseAutoFocus}
        onSuccess={handleSuccess}
      />
      <ReactivateDialog
        user={user}
        open={openKind === "reactivate"}
        onClose={handleClose}
        onCloseAutoFocus={handleCloseAutoFocus}
        onSuccess={handleSuccess}
      />
      <RevokeDialog
        user={user}
        open={openKind === "revoke"}
        onClose={handleClose}
        onCloseAutoFocus={handleCloseAutoFocus}
        onSuccess={handleSuccess}
      />
    </AdminContext.Provider>
  );
}

/** Top-row actions (25b) — only what `capabilities` allows. */
export function UserAdminActionButtons() {
  const { user, open } = useAdmin();
  const caps = user.capabilities;
  const showRevoke = caps.revokeSessions && user.activeSessionCount > 0;
  if (!showRevoke && !caps.suspend && !caps.reactivate) return null;
  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
      {showRevoke ? (
        <Button
          variant="secondary"
          size="md"
          className="w-full sm:w-auto"
          onClick={(event) => open("revoke", event.currentTarget)}
        >
          Keluarkan dari semua perangkat
        </Button>
      ) : null}
      {caps.suspend ? (
        <Button
          variant="secondary"
          size="md"
          className="w-full border-danger-tint-line text-danger sm:w-auto"
          onClick={(event) => open("suspend", event.currentTarget)}
        >
          Nonaktifkan
        </Button>
      ) : null}
      {caps.reactivate ? (
        <Button
          variant="secondary"
          size="md"
          className="w-full sm:w-auto"
          onClick={(event) => open("reactivate", event.currentTarget)}
        >
          Aktifkan kembali
        </Button>
      ) : null}
    </div>
  );
}

/** The Peran box control: SUPER_ADMIN gets "Ubah peran"; anyone else who
 *  cannot change roles sees the 25b lock. */
export function ChangeRoleButton({ viewerIsSuperAdmin }: { viewerIsSuperAdmin: boolean }) {
  const { user, open } = useAdmin();
  if (user.capabilities.changeRole) {
    return (
      <Button
        variant="secondary"
        size="md"
        className="min-h-(--height-touch-min) px-3 text-sm"
        onClick={(event) => open("role", event.currentTarget)}
      >
        Ubah peran
      </Button>
    );
  }
  if (viewerIsSuperAdmin) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-text-meta">
      <Lock aria-hidden="true" className="size-3.5" />
      Hanya Super admin
    </span>
  );
}

export function UserAdminResultBanner() {
  const { banner } = useAdmin();
  if (banner === null) return null;
  return (
    <div className="mt-4">
      <Banner tone="success" title={banner} autoDismissMs={0} />
    </div>
  );
}

// ------------------------------------------------------------------ dialogs

type DialogBaseProps = {
  user: AdminTarget;
  open: boolean;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
  onSuccess: (message: string) => void;
};

const EYEBROW = "-order-1 mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em]";
// Sticky (owner review 4): a tall dialog scrolls inside its 90dvh box, and
// the submit button must never sit below the fold.
const FOOTER =
  "sticky bottom-0 z-10 -mx-6 -mb-6 mt-6 flex flex-col gap-3 border-t border-border-soft bg-surface-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:rounded-b-dialog";

function ReasonField({
  register,
  error,
  placeholder,
  disabled,
}: {
  register: UseFormRegisterReturn;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="mt-5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-bold text-text">
        Alasan
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-primary-deep">
          Wajib
        </span>
      </label>
      <Textarea
        id={id}
        rows={3}
        className="mt-2"
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function FooterButtons({
  note,
  onCancel,
  confirm,
}: {
  note: string;
  onCancel: () => void;
  confirm: ReactNode;
}) {
  return (
    <div className={FOOTER}>
      <p className="text-xs text-text-meta">{note}</p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button type="button" variant="secondary" size="md" onClick={onCancel}>
          Batal
        </Button>
        {confirm}
      </div>
    </div>
  );
}

function ChangeRoleDialog({ user, open, onClose, onCloseAutoFocus, onSuccess }: DialogBaseProps) {
  const router = useRouter();
  const inFlight = useRef(false);
  const groupErrorId = `${useId()}-role-error`;
  const [error, setError] = useState<string | null>(null);
  const [groupError, setGroupError] = useState<string | null>(null);
  const defaults = { role: user.role, reason: "" };
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof changeRoleInput>, unknown, ChangeRoleInput>({
    resolver: standardSchemaResolver(changeRoleInput),
    defaultValues: defaults,
  });
  const selected = useWatch({ control, name: "role" }) ?? user.role;
  const first = firstOf(user.name);
  const staffLocked = !user.emailVerified;
  const wasOpen = useRef(false);

  // Every OPENING starts from the CURRENT props (owner review 1): after a
  // successful change the form was reset with the role from BEFORE the
  // refresh, so a reopen preselected the old role. Reset only on the
  // closed → open transition, never while the dialog is in use.
  useEffect(() => {
    if (open && !wasOpen.current) reset({ role: user.role, reason: "" });
    wasOpen.current = open;
  }, [open, user.role, reset]);

  function close(): void {
    reset(defaults);
    setError(null);
    setGroupError(null);
    onClose();
  }

  async function submit(values: ChangeRoleInput): Promise<void> {
    if (values.role === user.role) {
      setGroupError(SAME_ROLE_MESSAGE);
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setGroupError(null);
    try {
      const response = await fetch(`/api/cms/users/${encodeURIComponent(user.id)}/role`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: values.role, reason: values.reason }),
      });
      if (response.ok) {
        reset(defaults);
        router.refresh();
        onSuccess("Peran diubah.");
        return;
      }
      setError(await errorFor(response));
    } catch {
      setError(GENERIC_MESSAGE);
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent
        title="Pilih peran baru"
        className="wrap-anywhere sm:max-w-[600px]"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <p className={cn(EYEBROW, "wrap-anywhere text-text-meta")}>Ubah peran · {user.name}</p>
        <form noValidate onSubmit={(event) => void handleSubmit(submit)(event)} className="mt-4">
          {error ? (
            <div className="mb-4">
              <Banner tone="error" title={error} />
            </div>
          ) : null}
          {staffLocked ? (
            <p className="mb-3 text-sm text-text-muted">
              Email {first} belum terverifikasi — peran staf bisa diberikan setelah ia memverifikasi email.
            </p>
          ) : null}
          <fieldset
            aria-describedby={groupError ? groupErrorId : undefined}
            aria-invalid={groupError ? true : undefined}
          >
            <legend className="sr-only">Peran</legend>
            <div className="space-y-2">
              {USER_ROLES.map((role) => {
                const disabled = staffLocked && role !== "MEMBER";
                return (
                  <label
                    key={role}
                    className={cn(
                      "group flex min-h-(--height-touch-min) cursor-pointer items-start gap-3 rounded-card border border-border bg-surface px-4 py-3",
                      "has-[:checked]:border-2 has-[:checked]:border-text",
                      "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                    )}
                  >
                    <input
                      type="radio"
                      value={role}
                      disabled={disabled}
                      className="peer sr-only"
                      {...register("role")}
                    />
                    <span
                      aria-hidden="true"
                      className="mt-0.5 size-[18px] shrink-0 rounded-pill border-2 border-border-strong peer-checked:border-[5px] peer-checked:border-text"
                    />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-text">
                        {USER_ROLE_LABELS[role]}
                        {role === user.role ? (
                          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-text-meta">
                            Saat ini
                          </span>
                        ) : null}
                      </span>
                      <span className="block text-sm text-text-muted">{USER_ROLE_DESCRIPTIONS[role]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {groupError ? (
              <p id={groupErrorId} className="mt-2 text-sm text-danger">
                {groupError}
              </p>
            ) : null}
          </fieldset>

          <div className="mt-4 rounded-control bg-pending-tint p-4 text-sm text-pending-tint-text">
            <p>
              <strong>Setelah disimpan:</strong> {first} keluar dari semua perangkat dan harus masuk lagi.{" "}
              {selected === "MEMBER" ? "Sesi member berlaku 30 hari." : "Sesi staf berlaku 8 jam, bukan 30 hari."}
            </p>
          </div>

          <ReasonField
            register={register("reason")}
            error={errors.reason?.message}
            disabled={isSubmitting}
          />

          <FooterButtons
            note="Tercatat di audit log"
            onCancel={close}
            confirm={
              <Button type="submit" variant="dark" size="md" loading={isSubmitting}>
                Jadikan {USER_ROLE_LABELS[selected as UserRoleValue] ?? USER_ROLE_LABELS[user.role]}
              </Button>
            }
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}

function useStatusForm(status: SetStatusInput["status"]) {
  return useForm<z.input<typeof setStatusInput>, unknown, SetStatusInput>({
    resolver: standardSchemaResolver(setStatusInput),
    defaultValues: { status, reason: "" },
  });
}

function StatusDialog({
  user,
  open,
  onClose,
  onCloseAutoFocus,
  onSuccess,
  status,
  eyebrow,
  eyebrowClass,
  title,
  body,
  note,
  confirmLabel,
  confirmVariant,
  successMessage,
  placeholder,
}: DialogBaseProps & {
  status: SetStatusInput["status"];
  eyebrow: string;
  eyebrowClass: string;
  title: string;
  body: ReactNode;
  note: string;
  confirmLabel: string;
  confirmVariant: "danger" | "dark";
  successMessage: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useStatusForm(status);

  function close(): void {
    reset({ status, reason: "" });
    setError(null);
    onClose();
  }

  async function submit(values: SetStatusInput): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    try {
      const response = await fetch(`/api/cms/users/${encodeURIComponent(user.id)}/status`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: values.status, reason: values.reason }),
      });
      if (response.ok) {
        reset({ status, reason: "" });
        router.refresh();
        onSuccess(successMessage);
        return;
      }
      setError(await errorFor(response));
    } catch {
      setError(GENERIC_MESSAGE);
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent title={title} className="wrap-anywhere sm:max-w-[600px]" onCloseAutoFocus={onCloseAutoFocus}>
        <p className={cn(EYEBROW, eyebrowClass)}>{eyebrow}</p>
        <form noValidate onSubmit={(event) => void handleSubmit(submit)(event)} className="mt-4">
          {error ? (
            <div className="mb-4">
              <Banner tone="error" title={error} />
            </div>
          ) : null}
          {body}
          <ReasonField
            register={register("reason")}
            error={errors.reason?.message}
            placeholder={placeholder}
            disabled={isSubmitting}
          />
          <FooterButtons
            note={note}
            onCancel={close}
            confirm={
              <Button type="submit" variant={confirmVariant} size="md" loading={isSubmitting}>
                {confirmLabel}
              </Button>
            }
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ConsequenceRow({ ok, children }: { ok: boolean; children: string }) {
  return (
    <li className="flex items-start gap-3 text-[15px] text-text">
      {ok ? (
        <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} />
      ) : (
        <X aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" strokeWidth={3} />
      )}
      <span>{children}</span>
    </li>
  );
}

function SuspendDialog(props: DialogBaseProps) {
  const sessions = props.user.activeSessionCount;
  return (
    <StatusDialog
      {...props}
      status="SUSPENDED"
      eyebrow="Nonaktifkan akun"
      eyebrowClass="text-primary-deep"
      title={`Nonaktifkan ${props.user.name}?`}
      body={
        <ul className="space-y-2">
          <ConsequenceRow ok={false}>
            {sessions > 0
              ? `Tidak bisa masuk, dan langsung keluar dari ${sessions} perangkat`
              : "Tidak bisa masuk sampai diaktifkan kembali"}
          </ConsequenceRow>
          <ConsequenceRow ok>Progress, nilai, dan badge Lulus tetap tersimpan</ConsequenceRow>
          <ConsequenceRow ok>Bisa diaktifkan kembali kapan saja — tidak ada yang hilang</ConsequenceRow>
        </ul>
      }
      note="Bukan penghapusan — hapus akun hanya bisa oleh pemiliknya"
      confirmLabel="Nonaktifkan"
      confirmVariant="danger"
      successMessage="Akun dinonaktifkan."
      placeholder="Mis. penyalahgunaan akun, permintaan pemilik akun…"
    />
  );
}

function ReactivateDialog(props: DialogBaseProps) {
  return (
    <StatusDialog
      {...props}
      status="ACTIVE"
      eyebrow="Aktifkan kembali"
      eyebrowClass="text-text-meta"
      title={`Aktifkan kembali ${props.user.name}?`}
      body={
        <p className="text-[15px] text-text-muted">
          {firstOf(props.user.name)} bisa masuk lagi dengan akun yang sama. Progress dan nilainya tidak berubah.
        </p>
      }
      note="Tercatat di audit log"
      confirmLabel="Aktifkan kembali"
      confirmVariant="dark"
      successMessage="Akun diaktifkan kembali."
    />
  );
}

function RevokeDialog({ user, open, onClose, onCloseAutoFocus, onSuccess }: DialogBaseProps) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close(): void {
    setError(null);
    onClose();
  }

  async function confirm(): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/cms/users/${encodeURIComponent(user.id)}/sessions`, {
        method: "DELETE",
      });
      if (response.ok) {
        const body = (await response.json().catch(() => null)) as { data?: { revoked?: unknown } } | null;
        const revoked = typeof body?.data?.revoked === "number" ? body.data.revoked : 0;
        router.refresh();
        onSuccess(`${revoked} sesi diakhiri.`);
        return;
      }
      setError(await errorFor(response));
    } catch {
      setError(GENERIC_MESSAGE);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent
        title={`Keluarkan ${user.name} dari semua perangkat?`}
        className="wrap-anywhere sm:max-w-[600px]"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {error ? (
          <div className="mt-4">
            <Banner tone="error" title={error} />
          </div>
        ) : null}
        <p className="mt-3 text-[15px] text-text-muted">
          {user.activeSessionCount} sesi aktif akan berakhir. {firstOf(user.name)} tetap bisa masuk lagi kapan saja.
        </p>
        <FooterButtons
          note="Tercatat di audit log"
          onCancel={close}
          confirm={
            <Button type="button" variant="dark" size="md" loading={busy} onClick={() => void confirm()}>
              Keluarkan
            </Button>
          }
        />
      </DialogContent>
    </Dialog>
  );
}
