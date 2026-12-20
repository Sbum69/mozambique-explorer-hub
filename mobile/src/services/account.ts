import { supabase as db, site } from "@/integrations/supabase/client";
import { getAal, needsCode, getVerifiedTotp } from "@/lib/mfa";
import { LEGAL_VERSIONS as versions } from "@/lib/legal/versions";
import { registration, email } from "@/utils/guards";
export function getAuthCallbackUrl() {
  if (
    !site ||
    /(^|\.)(?:localhost|lovableproject\.com)$|^(?:id-)?preview--|^127\./i.test(
      new URL(site).hostname,
    )
  )
    throw Error("invalid site");
  return site + "/auth/callback";
}
export function check(r: { error: unknown }) {
  if (r.error) throw Error("refused");
}
export async function inspectAccount(id: string) {
  const current = await db.auth.getUser();
  check(current);
  if (current.data.user?.id !== id) throw Error("session");
  const aal = await getAal();
  if (!aal.current) throw Error();
  if (needsCode(aal)) {
    const factor = await getVerifiedTotp();
    if (!factor) throw Error();
    return { gate: "challenge", factor } as const;
  }
  const [legal, roles, profile, provinces] = await Promise.all([
    db.from("legal_acceptances").select("document,version").eq("user_id", id),
    db.from("user_roles").select("role").eq("user_id", id),
    db
      .from("profiles")
      .select(
        "display_name,phone,locale,province,duration_days,interests,muted_notification_types,avatar_url",
      )
      .eq("id", id)
      .single(),
    db.from("profile_provinces").select("provinces(code)").eq("profile_id", id),
  ]);
  [legal, roles, profile, provinces].forEach(check);
  if (
    !Object.entries(versions).every(([document, v]) =>
      legal.data?.some((r) => r.document === document && r.version === v),
    )
  )
    return { gate: "legal" } as const;
  const grants = roles.data!.map((r) => r.role);
  const role = grants.includes("admin")
    ? "admin"
    : grants.some((r) => r === "business_large" || r === "business_small")
      ? "business"
      : "tourist";
  if (role === "admin" && aal.current !== "aal2") return { gate: "enrol" } as const;
  return {
    gate: "ready",
    id,
    role,
    profile: profile.data!,
    provinces: provinces.data!.flatMap((r) => (r.provinces ? [r.provinces.code] : [])),
    mfa: aal.current === "aal2",
    mail: current.data.user.email,
  } as const;
}
export type Account = Extract<Awaited<ReturnType<typeof inspectAccount>>, { gate: "ready" }>;
export async function signUp(
  name: string,
  username: string,
  address: string,
  password: string,
  accepted: boolean,
  age: boolean,
) {
  if (!registration(name, username, password, accepted, age) || !email.safeParse(address).success)
    throw Error();
  const r = await db.auth.signUp({
    email: address,
    password,
    options: {
      emailRedirectTo: getAuthCallbackUrl(),
      data: {
        display_name: name.trim(),
        username: username.trim().toLowerCase(),
        terms_version: versions.terms,
        privacy_version: versions.privacy,
      },
    },
  });
  check(r);
  return !r.data.session;
}
export async function accept() {
  check(
    await db.rpc("accept_legal_documents", {
      _terms_version: versions.terms,
      _privacy_version: versions.privacy,
    }),
  );
}
export async function saveProfile(
  id: string,
  patch: {
    display_name?: string;
    phone?: string | null;
    muted_notification_types?: string[];
    avatar_url?: string | null;
  },
) {
  check(await db.from("profiles").update(patch).eq("id", id).select("id").single());
}
