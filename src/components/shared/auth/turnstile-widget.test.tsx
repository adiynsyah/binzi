// @vitest-environment jsdom
import "../../ui/test-env";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A-13 / A9c-3: failure feedback of the Turnstile widget. window.turnstile
// is a fake that captures the render options so each test can fire the
// callbacks Cloudflare would.

type Options = {
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": (code?: string) => void;
  "timeout-callback": () => void;
};

const COPY =
  "Verifikasi keamanan gagal. Pastikan jam HP diatur otomatis dan koneksi stabil, lalu coba lagi.";

let options: Options;
const render_ = vi.fn();
const reset = vi.fn();
const remove = vi.fn();

function installFakeTurnstile() {
  window.turnstile = {
    render: render_.mockImplementation((_el: HTMLElement, o: Options) => {
      options = o;
      return "widget-1";
    }),
    reset,
    remove,
  } as unknown as typeof window.turnstile;
}

async function mount() {
  const { TurnstileWidget } = await import("./turnstile-widget");
  const onVerify = vi.fn();
  const onExpire = vi.fn();
  const view = render(
    <TurnstileWidget siteKey="k" onVerify={onVerify} onExpire={onExpire} />,
  );
  await waitFor(() => expect(render_).toHaveBeenCalled());
  return { onVerify, onExpire, ...view };
}

beforeEach(() => {
  vi.resetModules();
  render_.mockReset();
  reset.mockReset();
  remove.mockReset();
  installFakeTurnstile();
});
afterEach(() => {
  delete window.turnstile;
  document.head.querySelectorAll("script").forEach((s) => s.remove());
});

describe("TurnstileWidget failures", () => {
  it("error with a code → one alert, the code and onExpire", async () => {
    const { onExpire } = await mount();
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => options["error-callback"]("300030"));
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert").textContent).toContain(COPY);
    expect(screen.getByText("Kode: 300030")).toBeTruthy();
  });

  it("error without a code → no code line", async () => {
    await mount();
    act(() => options["error-callback"]());
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByText(/Kode:/)).toBeNull();
  });

  it("three errors in a row → still the same single alert element", async () => {
    await mount();
    act(() => options["error-callback"]("300030"));
    const first = screen.getByRole("alert");
    act(() => options["error-callback"]("300031"));
    act(() => options["error-callback"]("300032"));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toBe(first);
    expect(screen.getByText("Kode: 300032")).toBeTruthy();
  });

  it("'Coba lagi' resets the widget by its id; button is >= 44px", async () => {
    await mount();
    act(() => options["error-callback"]("300030"));
    const button = screen.getByRole("button", { name: "Coba lagi" });
    expect(button.className).toContain("min-h-11");
    fireEvent.click(button);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledWith("widget-1");
  });

  it("success after an error removes the Banner and passes the token", async () => {
    const { onVerify } = await mount();
    act(() => options["error-callback"]("300030"));
    act(() => options.callback("tok"));
    expect(onVerify).toHaveBeenCalledWith("tok");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/Kode:/)).toBeNull();
  });

  it("expired → onExpire only: no Banner, no reset", async () => {
    const { onExpire } = await mount();
    act(() => options["expired-callback"]());
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(reset).not.toHaveBeenCalled();
  });

  it("timeout → onExpire only: no Banner, no reset", async () => {
    const { onExpire } = await mount();
    act(() => options["timeout-callback"]());
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(reset).not.toHaveBeenCalled();
  });
});

describe("TurnstileWidget script load failure", () => {
  it("shows the Banner; 'Coba lagi' loads the script again without reloading the page", async () => {
    delete window.turnstile; // force the script path
    const { TurnstileWidget } = await import("./turnstile-widget");
    const onExpire = vi.fn();
    const reload = vi.fn();
    const original = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...original, reload },
    });
    try {
      render(<TurnstileWidget siteKey="k" onVerify={vi.fn()} onExpire={onExpire} />);
      const scripts = () => document.head.querySelectorAll("script");
      expect(scripts()).toHaveLength(1);
      act(() => scripts()[0]!.dispatchEvent(new Event("error")));
      expect((await screen.findByRole("alert")).textContent).toContain(COPY);
      expect(screen.queryByText(/Kode:/)).toBeNull();
      expect(onExpire).toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
      await waitFor(() => expect(scripts()).toHaveLength(2));
      // second load succeeds → widget renders, Banner disappears
      installFakeTurnstile();
      act(() => scripts()[1]!.dispatchEvent(new Event("load")));
      await waitFor(() => expect(render_).toHaveBeenCalled());
      await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
      expect(reload).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: original,
      });
    }
  });
});
