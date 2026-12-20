import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import { useApp } from "@/state/session";
import { configured } from "@/integrations/supabase/client";
export function useData<T>(key: string, fn: () => Promise<T>, enabled = true, interval?: number) {
  const { uid } = useApp();
  return useQuery({
    queryKey: [uid || "guest", key],
    queryFn: () => fn(),
    enabled: enabled && configured,
    refetchInterval: interval ?? false,
  });
}
export function useAction() {
  const { online, t, reduced } = useApp();
  const lock = useRef(false);
  const [busy, set] = useState(false);
  const qc = useQueryClient();
  async function run(fn: () => Promise<unknown>, message?: string, failure?: string) {
    if (lock.current) return false;
    if (!online) {
      Alert.alert(t("Sem ligação", "Offline"));
      return false;
    }
    lock.current = true;
    set(true);
    try {
      await fn();
      void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "identity" });
      if (!reduced) void Haptics.selectionAsync().catch(() => {});
      if (message) Alert.alert(message);
      return true;
    } catch {
      Alert.alert(
        t("Não foi possível confirmar", "Unable to confirm"),
        failure ??
          t(
            "Verifica os dados e atualiza antes de repetir.",
            "Check your details and refresh before trying again.",
          ),
      );
      return false;
    } finally {
      lock.current = false;
      set(false);
    }
  }
  return { busy, run };
}
