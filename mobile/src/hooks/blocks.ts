import { useQueryClient } from "@tanstack/react-query";
import { useData } from "./data";
import { vault } from "@/integrations/supabase/client";
import { useApp } from "@/state/session";
import { uuid } from "@/utils/guards";
export function useBlocks() {
  const { uid } = useApp();
  const key = "blocked." + (uid || "guest");
  const cache = useQueryClient();
  const query = useData("blocked", async () => {
    const raw = await vault.getItem(key);
    return raw ? uuid.array().parse(JSON.parse(raw)) : [];
  });
  async function change(id?: string) {
    if (!query.data) throw Error();
    const next = id ? [...new Set([...query.data, uuid.parse(id)])] : [];
    await vault.setItem(key, JSON.stringify(next));
    cache.setQueryData([uid || "guest", "blocked"], next);
  }
  return { query, change };
}
