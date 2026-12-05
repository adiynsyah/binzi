// @vitest-environment jsdom
import "@/components/ui/test-env";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CaraKerjanya } from "./cara-kerjanya";
import { CtaPenutup } from "./cta-penutup";

// Pilot finding (gladi 2 Des): course pages need an account, so the beranda
// must not promise a preview without one; no dummy STR either.
describe("beranda copy", () => {
  it.each([
    ["CaraKerjanya", CaraKerjanya],
    ["CtaPenutup", CtaPenutup],
  ])("%s has no account-free promise, course count or STR", (_, Component) => {
    const { container } = render(<Component />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/tanpa akun/i);
    expect(text).not.toMatch(/tidak perlu akun/i);
    expect(text).not.toContain("Tiga kursus");
    expect(text).not.toContain("1234 5678");
  });

  it("tells visitors to register free to start", () => {
    expect(render(<CtaPenutup />).container.textContent).toContain(
      "Daftar gratis untuk mulai.",
    );
  });
});
