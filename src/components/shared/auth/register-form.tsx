"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordField } from "@/components/ui/password-field";
import { cn } from "@/lib/utils";
import { signUpSchema } from "@/modules/auth/schema";
import { RESEARCH_CONSENT_LABEL } from "@/modules/user/schema";

import { authClient } from "./auth-client";
import {
  googleFailedNotice,
  mapSignUpError,
  type AuthNotice,
} from "./auth-errors";
import {
  CAPTCHA_WAIT_COPY,
  POST_LOGIN_DEFAULT_PATH,
  VERIFICATION_CALLBACK_PATH,
} from "./constants";
import { GoogleButton } from "./google-button";
import { TurnstileWidget } from "./turnstile-widget";

// Registration form (card A-13; screens 3a desktop / 3d mobile / 3t tablet,
// validation states 3c). The validation RULES are the shared server schema
// (signUpSchema + passwordSchema — single source since A-09); consent is a
// client-side gate only, so it lives in a form-local schema extension
// instead of the server contract. Anti-enumeration (§14.2): a duplicate
// email answers 200 with NO email sent, so the success panel copy below is
// deliberately identical for fresh and already-registered addresses.
// Card S6-05: the legal links open in a NEW TAB so a half-filled form is
// never lost, and an optional research-consent box (unchecked by default)
// travels with the sign-up as `researchConsent` — the server stores it with
// its own timestamp in the account INSERT (src/modules/auth/better-auth.ts).

/** 2b/3c per-field display copy (the schema decides WHEN it shows). */
const EMAIL_ERROR_COPY = "Format email belum benar — contoh: nama@email.com";
const PASSWORD_ERROR_COPY = "Minimal 8 karakter dan mengandung huruf serta angka";
const CONSENT_ERROR_COPY = "Centang persetujuan untuk melanjutkan";

/** Legal pages open in a new tab: the form's values must survive. */
const NEW_TAB_LINK_PROPS = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;
const LEGAL_LINK_CLASS =
  "font-bold text-primary-deep underline underline-offset-2 transition-colors duration-200 ease-out hover:text-primary-deeper";

const formSchema = z.object({
  ...signUpSchema.shape,
  consent: z.boolean().refine((value) => value, { message: CONSENT_ERROR_COPY }),
  researchConsent: z.boolean(),
});

type RegisterFormValues = z.infer<typeof formSchema>;
type SignUpBody = Parameters<typeof authClient.signUp.email>[0];

export type RegisterFormProps = {
  googleEnabled: boolean;
  turnstileSiteKey: string | null;
  /** Whitelisted `?error=` notice from an OAuth callback. */
  initialError?: AuthNotice | null;
};

export function RegisterForm({
  googleEnabled,
  turnstileSiteKey,
  initialError = null,
}: RegisterFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: standardSchemaResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      consent: false,
      researchConsent: false,
    },
  });

  const [notice, setNotice] = useState<AuthNotice | null>(initialError);
  const [registered, setRegistered] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  // C-08 a: wait notice, armed only by an activation without a token.
  const [captchaWait, setCaptchaWait] = useState(false);

  const needsCaptcha = turnstileSiteKey !== null;

  // A token arriving clears the wait notice (C-08 a3).
  const handleCaptchaVerify = (token: string) => {
    setCaptchaToken(token);
    setCaptchaWait(false);
  };

  const onSubmit = handleSubmit(async (values) => {
    // Fresh attempt: drop the old banner so a new failure remounts
    // role="alert" (re-announced) instead of mutating the old one.
    setNotice(null);
    // Token guard in the HANDLER, not just the control (C-08 a2): Enter
    // in any field and a click on the aria-disabled submit both land
    // here — no request may leave without a token.
    if (needsCaptcha && !captchaToken) {
      setCaptchaWait(true);
      return;
    }
    // S6-05: `researchConsent` is a server-side additional field the
    // un-plugged client SDK does not type; the server validates it
    // (boolean only) and adds the time itself.
    const signUpBody: SignUpBody & { researchConsent: boolean } = {
      name: values.name,
      email: values.email,
      password: values.password,
      researchConsent: values.researchConsent,
      // Where the verification link lands after /api/auth/verify-email.
      callbackURL: VERIFICATION_CALLBACK_PATH,
    };
    const { error } = await authClient.signUp.email(
      signUpBody as SignUpBody,
      {
        headers: { "x-captcha-response": captchaToken ?? "" },
      },
    );
    if (needsCaptcha) {
      setCaptchaToken(null);
      setCaptchaKey((key) => key + 1);
    }

    // A 200 here means "check your email" for BOTH a fresh sign-up and a
    // duplicate address — the panel copy must not distinguish them.
    if (!error) {
      setRegistered(true);
      return;
    }
    setNotice(mapSignUpError(error));
  });

  if (registered) {
    return (
      <div
        role="status"
        className="rounded-card border border-border-soft bg-surface-2 p-6"
      >
        <h2 className="text-[24px] leading-[1.24] font-black tracking-[-0.02em] text-text">
          Cek email Anda.
        </h2>
        <p className="mt-3 text-sm text-text-muted">
          Jika alamat ini belum terdaftar, kami mengirim tautan verifikasi yang
          berlaku 24 jam.
        </p>
        <p className="mt-3 text-sm text-text-muted">
          Sudah punya akun?{" "}
          <Link
            href="/masuk"
            className="font-bold text-primary-deep transition-colors duration-200 ease-out hover:text-primary-deeper"
          >
            Masuk
          </Link>{" "}
          atau{" "}
          <Link
            href="/lupa-password"
            className="font-bold text-primary-deep transition-colors duration-200 ease-out hover:text-primary-deeper"
          >
            reset password
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {googleEnabled ? (
        <>
          <GoogleButton
            label="Daftar dengan Google"
            callbackURL={POST_LOGIN_DEFAULT_PATH}
            errorCallbackURL="/daftar"
            onError={() => setNotice(googleFailedNotice())}
          />
          <p className="text-sm text-text-muted">
            Tanpa verifikasi email — email Google sudah terverifikasi. Jika
            email itu sudah punya akun BINZI, akunnya ditautkan.
          </p>
          <div aria-hidden="true" className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-border-soft" />
            <span className="text-xs text-text-meta">atau pakai email</span>
            <span className="h-px flex-1 bg-border-soft" />
          </div>
        </>
      ) : null}

      {notice ? <Banner tone="error" title={notice.message} /> : null}

      <Field label="Nama lengkap" error={errors.name ? "Nama wajib diisi" : undefined}>
        <Input
          type="text"
          autoComplete="name"
          placeholder="Nama lengkap"
          disabled={isSubmitting}
          {...register("name")}
        />
      </Field>

      <Field label="Email" error={errors.email ? EMAIL_ERROR_COPY : undefined}>
        <Input
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@email.com"
          disabled={isSubmitting}
          {...register("email")}
        />
      </Field>

      {/* PasswordField is a controlled component (value + onChange); RHF's
          plain register() needs its ref to land in _fields, which a custom
          component never forwards — Controller is the intended wiring.
          C-08 e: the forwarded ref lets RHF focus the field on error. */}
      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <PasswordField
            label="Password"
            name={field.name}
            value={field.value}
            onChange={(event) => field.onChange(event.target.value)}
            disabled={isSubmitting}
            loading={isSubmitting}
            error={errors.password ? PASSWORD_ERROR_COPY : undefined}
            ref={field.ref}
          />
        )}
      />

      {needsCaptcha ? (
        <TurnstileWidget
          key={captchaKey}
          siteKey={turnstileSiteKey as string}
          onVerify={handleCaptchaVerify}
          onExpire={() => setCaptchaToken(null)}
        />
      ) : null}

      <div>
        <div className="flex items-start gap-2">
          <Controller
            control={control}
            name="consent"
            render={({ field }) => (
              <Checkbox
                id="register-consent"
                checked={field.value ?? false}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                disabled={isSubmitting}
                aria-invalid={errors.consent ? true : undefined}
                aria-describedby={errors.consent ? "register-consent-error" : undefined}
                // C-08 e: Radix forwards the ref to the root button, so RHF
                // can focus the unchecked consent on a failed submit.
                ref={field.ref}
              />
            )}
          />
          <label
            htmlFor="register-consent"
            className="mt-3 text-sm leading-relaxed text-text-muted"
          >
            Saya menyetujui{" "}
            <Link
              href="/syarat-ketentuan"
              {...NEW_TAB_LINK_PROPS}
              className={LEGAL_LINK_CLASS}
            >
              Syarat &amp; Ketentuan
            </Link>{" "}
            dan{" "}
            <Link
              href="/kebijakan-privasi"
              {...NEW_TAB_LINK_PROPS}
              className={LEGAL_LINK_CLASS}
            >
              Kebijakan Privasi
            </Link>
            , termasuk penyimpanan progres belajar saya.
          </label>
        </div>
        {errors.consent ? (
          <p id="register-consent-error" className="mt-1 text-sm text-danger">
            {CONSENT_ERROR_COPY}
          </p>
        ) : null}
      </div>

      {/* S6-05: optional research consent, separate from the required box
          above and unchecked by default. */}
      <div className="flex items-start gap-2">
        <Controller
          control={control}
          name="researchConsent"
          render={({ field }) => (
            <Checkbox
              id="register-research-consent"
              checked={field.value ?? false}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              disabled={isSubmitting}
              ref={field.ref}
            />
          )}
        />
        <label
          htmlFor="register-research-consent"
          className="mt-3 text-sm leading-relaxed text-text-muted"
        >
          {RESEARCH_CONSENT_LABEL}{" "}
          <Link
            href="/kebijakan-privasi"
            {...NEW_TAB_LINK_PROPS}
            className={LEGAL_LINK_CLASS}
          >
            Kebijakan Privasi
          </Link>
        </label>
      </div>

      <div>
        <Button
          type="submit"
          className="w-full"
          loading={isSubmitting}
          loadingLabel="Mendaftarkan…"
          softDisabled={needsCaptcha && !captchaToken}
          aria-describedby={captchaWait ? "register-captcha-wait" : undefined}
        >
          Buat Akun Gratis
        </Button>
        {/* C-08 a3: mounted EMPTY from the start so the filled text is
            announced (Enter happens in an input, not on the button). */}
        {needsCaptcha ? (
          <p
            role="status"
            id="register-captcha-wait"
            className={cn("text-sm text-text-muted", captchaWait && "mt-2")}
          >
            {captchaWait ? CAPTCHA_WAIT_COPY : ""}
          </p>
        ) : null}
      </div>
    </form>
  );
}
