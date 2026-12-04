// @vitest-environment jsdom
import "./../ui/test-env";

import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { LoginMarketing, RegisterMarketing } from "./auth/auth-panels";
import { SiteFooter } from "./site-footer";

// Owner decision 4 Dec: no STR claim until a real number is confirmed.
describe("reviewer claim without STR", () => {
  it("footer says reviewed by a nutritionist, nothing about STR", () => {
    const text = render(<SiteFooter />).container.textContent ?? "";
    expect(text).toContain("Materi ditinjau ahli gizi");
    expect(text).not.toContain("ber-STR");
  });

  it.each([
    ["LoginMarketing", LoginMarketing],
    ["RegisterMarketing", RegisterMarketing],
  ])("%s has the same wording", (_, Panel) => {
    const text = render(<Panel />).container.textContent ?? "";
    expect(text).toContain("Materi ditinjau ahli gizi");
    expect(text).not.toContain("ber-STR");
  });

  it("login panel names the role ahli gizi, not editor", () => {
    const text = render(<LoginMarketing />).container.textContent ?? "";
    expect(text).toContain("Akun admin & ahli gizi");
    expect(text).not.toMatch(/editor/i);
  });
});
