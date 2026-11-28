import { describe, expect, it } from "vitest";

import { homeCtaSecondary } from "./home-cta";
import { HOME_CTA_TXT } from "./texts/home-cta";

describe("Home action bar: second button by role", () => {
  it("visitor: unchanged, 'Explore the app' through login", () => {
    expect(homeCtaSecondary(undefined, true)).toEqual({
      kind: "app",
      to: "/login",
      search: { redirect: "/dashboard" },
    });
    expect(homeCtaSecondary("guest", true).kind).toBe("app");
  });

  it("tourist: unchanged, 'Explore the app' to the traveller panel", () => {
    expect(homeCtaSecondary("user", false)).toEqual({ kind: "app", to: "/dashboard" });
  });

  it("business only: 'Open the business panel' to /business-dashboard", () => {
    expect(homeCtaSecondary("business-small", false)).toEqual({
      kind: "business",
      to: "/business-dashboard",
    });
    expect(homeCtaSecondary("business-large", false).kind).toBe("business");
  });

  it("admin (also when the account is a business too): unchanged, admin wins", () => {
    // AuthContext resolves admin + business to the "admin" role (rolePriority).
    expect(homeCtaSecondary("admin", false)).toEqual({ kind: "app", to: "/admin" });
  });

  it("business texts exist in PT and EN", () => {
    expect(HOME_CTA_TXT.pt.business).toBe("Explorar o painel do negócio");
    expect(HOME_CTA_TXT.en.business).toBe("Open the business panel");
    expect(HOME_CTA_TXT.pt.businessSub).toBe("Reservas, recompensas e disponibilidade");
    expect(HOME_CTA_TXT.en.businessSub).toBe("Bookings, rewards and availability");
  });
});
