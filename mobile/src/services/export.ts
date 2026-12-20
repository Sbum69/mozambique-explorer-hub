import { File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { supabase as db } from "@/integrations/supabase/client";
import { readAll } from "@/lib/read-all";
import { shareFile } from "./media";
import { check } from "./account";
export async function exportData(uid: string) {
  const user = await db.auth.getUser();
  if (user.data.user?.id !== uid) throw Error();
  const profile = await db.from("profiles").select("*").eq("id", uid).single();
  const roles = await db.from("user_roles").select("role").eq("user_id", uid);
  const provinces = await db
    .from("profile_provinces")
    .select("provinces(code,name_pt,name_en)")
    .eq("profile_id", uid);
  [profile, roles, provinces].forEach(check);
  const output: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    account: { id: uid, email: user.data.user.email },
    profile: profile.data,
    roles: roles.data,
    preferred_provinces: provinces.data,
  };
  for (const [table, column] of [
    ["favorites", "user_id"],
    ["bookings", "customer_id"],
    ["community_posts", "author_id"],
    ["community_post_reactions", "user_id"],
    ["points_ledger", "user_id"],
    ["routes", "owner_id"],
    ["reward_redemptions", "user_id"],
    ["platform_feedback", "user_id"],
  ] as const) {
    const r = await readAll((o) =>
      db
        .from(table)
        .select("*")
        .filter(column, "eq", uid)
        .order("created_at")
        .order("id")
        .range(o, o + 499),
    );
    check(r);
    output[table] = r.data;
  }
  if ((await db.auth.getUser()).data.user?.id !== uid) throw Error();
  const file = new File(Paths.cache, "Rovuma-" + randomUUID() + ".json");
  file.create();
  try {
    file.write(JSON.stringify(output, null, 2));
    await shareFile(file, "application/json");
  } finally {
    if (file.exists) file.delete();
  }
}
