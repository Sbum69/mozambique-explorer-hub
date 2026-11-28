import type { UserRole } from "@/contexts/AuthContext";

/**
 * Second button of the Home action bar (HomeCta). Only accounts whose role is business (and not
 * admin: admin wins, as in AuthContext's role priority) get "Open the business panel"; visitors,
 * tourists and admins keep "Explore the app" exactly as before.
 */
export type HomeCtaSecondary =
  | { kind: "app"; to: "/login"; search: { redirect: "/dashboard" } }
  | { kind: "app"; to: "/dashboard" | "/admin"; search?: undefined }
  | { kind: "business"; to: "/business-dashboard"; search?: undefined };

export function homeCtaSecondary(role: UserRole | undefined, isGuest: boolean): HomeCtaSecondary {
  // Visitors sign in first; /login turns "/dashboard" into the panel of their role.
  if (isGuest || !role || role === "guest")
    return { kind: "app", to: "/login", search: { redirect: "/dashboard" } };
  if (role === "admin") return { kind: "app", to: "/admin" };
  if (role === "business-small" || role === "business-large")
    return { kind: "business", to: "/business-dashboard" };
  return { kind: "app", to: "/dashboard" };
}
