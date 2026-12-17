import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readAll } from "./read-all";

const PAGE = 499;

/**
 * "Export my data": everything the signed-in user owns, read with their own session (RLS applies,
 * so nothing of other people can come out). Returned as plain JSON for a file download.
 */
export const exportMyData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const uid = context.userId;
    const must = <T>(name: string, r: { data: T; error: { message: string } | null }): T => {
      if (r.error) throw new Error(`EXPORT_FAILED:${name}`);
      return r.data;
    };

    const [profile, roles, provinces] = await Promise.all([
      sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("user_roles").select("role").eq("user_id", uid),
      sb
        .from("profile_provinces")
        .select("provinces(code, name_pt, name_en)")
        .eq("profile_id", uid),
    ]);
    const lists = await Promise.all([
      readAll((o) =>
        sb
          .from("bookings")
          .select("*")
          .eq("customer_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("favorites")
          .select("*")
          .eq("user_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("points_ledger")
          .select("*")
          .eq("user_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("community_posts")
          .select("*")
          .eq("author_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("community_post_reactions")
          .select("*")
          .eq("user_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("routes")
          .select("*")
          .eq("owner_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("reward_redemptions")
          .select("*")
          .eq("user_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
      readAll((o) =>
        sb
          .from("platform_feedback")
          .select("*")
          .eq("user_id", uid)
          .order("created_at")
          .range(o, o + PAGE),
      ),
    ]);
    const names = [
      "bookings",
      "favorites",
      "points",
      "community_posts",
      "community_reactions",
      "itineraries",
      "reward_redemptions",
      "platform_feedback",
    ] as const;

    return {
      exported_at: new Date().toISOString(),
      account: { id: uid, email: (context.claims as { email?: string }).email ?? null },
      profile: must("profile", profile),
      roles: must("roles", roles)?.map((r) => r.role) ?? [],
      preferred_provinces: must("provinces", provinces) ?? [],
      ...Object.fromEntries(
        lists.map((r, i) => {
          if (r.error) throw new Error(`EXPORT_FAILED:${names[i]}`);
          return [names[i], r.data as unknown[]];
        }),
      ),
    };
  });

const DELETE_ERRORS = [
  "NOT_AUTHENTICATED",
  "CONFIRMATION_REQUIRED",
  "LAST_ADMIN",
  "BUSINESS_HAS_FUTURE_BOOKINGS",
  "HAS_FUTURE_BOOKINGS",
] as const;
export type DeleteAccountError = (typeof DELETE_ERRORS)[number] | "FAILED";

export type DeleteAccountResult =
  | {
      ok: true;
      outcome: "deleted" | "anonymised";
      filesRemoved: number;
      storageIncomplete: boolean;
    }
  | { ok: false; error: DeleteAccountError };

/**
 * "Delete my account" (Settings → Privacy, /apagar-conta). First public.delete_my_account runs with
 * the person's own session: it checks the rules (future bookings, last admin) and deletes or
 * anonymises the account. Only when it succeeds, the person's files in the personal buckets are
 * removed with the service role (src/lib/account-deletion.ts). If it refuses, nothing is removed.
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const confirm = (input as { confirm?: unknown } | null)?.confirm;
    if (typeof confirm !== "string" || confirm.length > 20) throw new Error("INVALID_INPUT");
    return { confirm };
  })
  .handler(async ({ context, data }): Promise<DeleteAccountResult> => {
    const uid = context.userId;
    const { data: outcome, error } = await context.supabase.rpc("delete_my_account", {
      _confirm: data.confirm,
    });
    if (error) {
      const known = DELETE_ERRORS.find((code) => error.message.includes(code));
      return { ok: false, error: known ?? "FAILED" };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { COMMUNITY_PHOTOS, removeUserFiles } = await import("./account-deletion");
    const report = await removeUserFiles(supabaseAdmin.storage, uid);
    // A community experience outlives its author (submitted_by is set to null): drop the link to a
    // photo that no longer exists, so the card shows no photo instead of a broken one.
    const gone = report.removed[COMMUNITY_PHOTOS] ?? [];
    if (gone.length) {
      const { error: unlinkError } = await supabaseAdmin
        .from("community_experiences")
        .update({ image_path: null })
        .in("image_path", gone);
      if (unlinkError) console.error("delete_account_unlink_failed", unlinkError.message);
    }
    if (report.failed.length) console.error("delete_account_storage_failed", report.failed);

    const filesRemoved = Object.values(report.removed).reduce((n, paths) => n + paths.length, 0);
    return {
      ok: true,
      outcome: outcome === "anonymised" ? "anonymised" : "deleted",
      filesRemoved,
      storageIncomplete: report.failed.length > 0,
    };
  });

async function requireAdminCaller(context: {
  supabase: {
    rpc: (
      fn: "has_role",
      args: { _user_id: string; _role: "admin" },
    ) => PromiseLike<{ data: unknown; error: unknown }>;
  };
  userId: string;
}) {
  // has_role also requires the admin's 2FA session (aal2, migration 0050).
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || data !== true) throw new Error("Forbidden");
}

async function leftoverFiles() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { listLeftoverFiles } = await import("./account-deletion");
  const files = await listLeftoverFiles(supabaseAdmin.storage, async (ids) => {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("id, deleted_at")
      .in("id", ids);
    if (error) throw new Error("PROFILES_FAILED");
    const alive = new Set((data ?? []).filter((p) => !p.deleted_at).map((p) => p.id));
    return new Set(ids.filter((id) => !alive.has(id)));
  });
  return { supabaseAdmin, files };
}

/** Admin → Launch status: files of deleted accounts still in Storage (nothing is removed here). */
export const listDeletedAccountFiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdminCaller(context);
    return (await leftoverFiles()).files;
  });

/**
 * Removes the files the admin saw in the list. Only those still belonging to a deleted account are
 * removed (the list is checked again on the server), so nothing else can be deleted through here.
 */
export const removeDeletedAccountFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const files = (input as { files?: unknown } | null)?.files;
    if (!Array.isArray(files) || files.length > 1000) throw new Error("INVALID_INPUT");
    return {
      files: files.map((f) => {
        const { bucket, path } = (f ?? {}) as { bucket?: unknown; path?: unknown };
        if (typeof bucket !== "string" || typeof path !== "string")
          throw new Error("INVALID_INPUT");
        return { bucket, path };
      }),
    };
  })
  .handler(async ({ context, data }) => {
    await requireAdminCaller(context);
    const { supabaseAdmin, files } = await leftoverFiles();
    const current = new Set(files.map((f) => `${f.bucket}/${f.path}`));
    const byBucket = new Map<string, string[]>();
    for (const f of data.files) {
      if (!current.has(`${f.bucket}/${f.path}`)) continue;
      byBucket.set(f.bucket, [...(byBucket.get(f.bucket) ?? []), f.path]);
    }
    const removed: string[] = [];
    const failed: string[] = [];
    for (const [bucket, paths] of byBucket) {
      const { error } = await supabaseAdmin.storage.from(bucket).remove(paths);
      if (error) failed.push(...paths.map((p) => `${bucket}/${p}`));
      else removed.push(...paths.map((p) => `${bucket}/${p}`));
    }
    return { removed, failed, skipped: data.files.length - removed.length - failed.length };
  });
