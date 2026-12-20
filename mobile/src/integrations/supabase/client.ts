import "react-native-url-polyfill/auto";
import { createClient, processLock } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { origin, publicKey } from "@/utils/guards";
import { chunked } from "@/auth/vault";
import type { Database } from "./types";
export const backend = origin(process.env.EXPO_PUBLIC_SUPABASE_URL);
export const site = origin(process.env.EXPO_PUBLIC_SITE_URL);
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!(backend && site && publicKey(key));
export const vault = chunked({
  getItem: SecureStore.getItemAsync,
  removeItem: SecureStore.deleteItemAsync,
  setItem: (k, v) =>
    SecureStore.setItemAsync(k, v, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
});
export const sessionKey = "rovuma." + (backend ? new URL(backend).hostname : "none");
const boundedFetch: typeof fetch = async (input, init) => {
  const url = typeof input === "string" ? input : "url" in input ? input.url : input.href;
  if (!configured || new URL(url).origin !== backend) throw Error("network boundary");
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 25000);
  if (init?.signal?.aborted) abort();
  init?.signal?.addEventListener("abort", abort);
  try {
    return await fetch(input, { ...init, signal: controller.signal, redirect: "error" });
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener("abort", abort);
  }
};
export const supabase = createClient<Database>(
  backend ?? "https://invalid.invalid",
  configured ? key! : "disabled",
  {
    auth: {
      storage: vault,
      storageKey: sessionKey,
      autoRefreshToken: false,
      persistSession: configured,
      detectSessionInUrl: false,
      lock: processLock,
    },
    global: { fetch: boundedFetch },
  },
);
