"use client";

// Focus hand-off for the 7i report page (card A9 §3.2). After "Kirim
// laporan" succeeds, router.refresh() swaps the form state for the
// "menunggu" state: the form AND its h1 leave the DOM, and focus used to
// fall to <body>. The form cannot focus the new h1 itself (it is unmounted
// by then), so it leaves a ONE-SHOT request here and the new state's h1
// takes focus when it mounts.
//
// The request is the page's pathname (only the h1 on the SAME page may
// consume it) and is cleared on every path:
// - consumed by the matching h1 on mount;
// - a failed send (non-2xx or network error) never sets it, and clears any
//   value left over;
// - the form unmounting WITHOUT a successful send clears it;
// - a freshly mounted form clears a stale value (a refresh that never
//   landed).
// A plain page load never moves focus: nothing set the request.
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

let pendingPath: string | null = null;

/** Called by the form after a successful send, right before refresh. */
export function requestReportHeadingFocus(): void {
  pendingPath = window.location.pathname;
}

/** Drops any pending request (failure, unmount without success, new form). */
export function clearReportHeadingFocus(): void {
  pendingPath = null;
}

/** Test/inspection helper: the pending request, if any. */
export function pendingReportHeadingFocus(): string | null {
  return pendingPath;
}

/** The h1 of a report state; takes focus once when a request matches. */
export function ReportStateHeading({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (pendingPath !== null && pendingPath === window.location.pathname) {
      pendingPath = null;
      ref.current?.focus();
    }
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className={cn(className, "outline-none")}>
      {children}
    </h1>
  );
}
