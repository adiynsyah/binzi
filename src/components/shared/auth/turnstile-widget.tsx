"use client";

import { useEffect, useRef, useState } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";

// Cloudflare Turnstile widget (card A-13, AUTH-10) — no third-party React
// wrapper: the official script is loaded once per page and the widget is
// rendered explicitly into a container div. The TOKEN it produces is
// single-use; owning forms remount the widget (key change) after every
// submit so a fresh token is produced for the next attempt.

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js";

// Minimal surface of window.turnstile this component touches.
type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      size?: "normal" | "compact" | "flexible";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: (code?: string) => void;
      "timeout-callback"?: () => void;
    },
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.addEventListener("load", () => resolve());
      script.addEventListener("error", () => {
        scriptPromise = null;
        reject(new Error("Gagal memuat script Turnstile"));
      });
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

// Failure shown under the widget. Turnstile's own automatic retry (8 s),
// refresh-expired and refresh-timeout stay at their defaults; this only
// makes a failure visible and gives the visitor a manual way out. Repeated
// errors from the automatic retry update `code` in place: the Banner element
// is never remounted, so its role="alert" is announced once.
type Failure = { kind: "widget"; code: string | null } | { kind: "script" };

const FAILURE_COPY =
  "Verifikasi keamanan gagal. Pastikan jam HP diatur otomatis dan koneksi stabil, lalu coba lagi.";

export type TurnstileWidgetProps = {
  siteKey: string;
  /** Fires with the single-use token once the challenge passes. */
  onVerify: (token: string) => void;
  /** Token expired, timed out or errored — the owner must drop the stored token. */
  onExpire?: () => void;
  className?: string;
};

export function TurnstileWidget({
  siteKey,
  onVerify,
  onExpire,
  className,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // Bumped by "Coba lagi" after a script load failure: re-runs the loader
  // effect without remounting the form (typed email/password stay put).
  const [loadAttempt, setLoadAttempt] = useState(0);
  // Keep latest callbacks without re-rendering the widget.
  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onVerifyRef.current = onVerify;
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    let cancelled = false;
    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        // A retried script load succeeded: drop the script-failure Banner
        // (before render, which may report an error synchronously).
        setFailure((prev) => (prev?.kind === "script" ? null : prev));
        widgetIdRef.current = window.turnstile.render(
          containerRef.current,
          {
            sitekey: siteKey,
            size: "flexible",
            callback: (token) => {
              setFailure(null);
              onVerifyRef.current(token);
            },
            // Expired / timed out: Turnstile refreshes by itself, so only
            // the stored token is dropped — no Banner, no manual reset.
            "expired-callback": () => onExpireRef.current?.(),
            "timeout-callback": () => onExpireRef.current?.(),
            "error-callback": (code) => {
              onExpireRef.current?.();
              const next = code ? String(code) : null;
              setFailure((prev) =>
                prev?.kind === "widget" && prev.code === next
                  ? prev
                  : { kind: "widget", code: next },
              );
            },
          },
        );
      })
      .catch(() => {
        if (cancelled) return;
        onExpireRef.current?.();
        setFailure({ kind: "script" });
      });
    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, loadAttempt]);

  const handleRetry = () => {
    if (failure?.kind === "script") {
      setLoadAttempt((n) => n + 1);
    } else if (widgetIdRef.current !== null) {
      window.turnstile?.reset(widgetIdRef.current);
    }
  };

  return (
    <div className={className ?? "w-full"}>
      <div
        ref={containerRef}
        role="complementary"
        aria-label="Verifikasi anti-robot Cloudflare Turnstile"
        className="min-h-11 w-full"
      />
      {failure ? (
        <div className="mt-3">
          <Banner
            tone="error"
            title={FAILURE_COPY}
            action={
              <Button
                type="button"
                variant="secondary"
                className="min-h-11"
                onClick={handleRetry}
              >
                Coba lagi
              </Button>
            }
          />
          {/* Outside the alert: a changing code must not re-announce it. */}
          {failure.kind === "widget" && failure.code ? (
            <p className="mt-2 font-mono text-xs text-text-muted">
              Kode: {failure.code}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
