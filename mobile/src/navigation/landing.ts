import type { Account } from "@/services/account";
export function roleLandingTarget(account: {
  role: Account["role"];
  profile: Pick<Account["profile"], "province">;
}) {
  if (account.role === "admin" || account.role === "business") return "/manage";
  return account.profile.province ? "/me" : "/preferences";
}
