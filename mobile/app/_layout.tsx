import { roleLandingTarget } from "@/navigation/landing";
import { Stack, router, useRootNavigationState, type ErrorBoundaryProps } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  AppState,
  AccessibilityInfo,
  View,
  Text,
  Button,
  ActivityIndicator,
  useColorScheme,
  Alert,
} from "react-native";
import { useFonts } from "expo-font";
import { Archivo_400Regular } from "@expo-google-fonts/archivo/400Regular";
import { Archivo_800ExtraBold } from "@expo-google-fonts/archivo/800ExtraBold";
import { InstrumentSerif_400Regular_Italic } from "@expo-google-fonts/instrument-serif/400Regular_Italic";
import { JetBrainsMono_400Regular } from "@expo-google-fonts/jetbrains-mono/400Regular";
import { StatusBar } from "expo-status-bar";
import { useNetworkState } from "expo-network";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  onlineManager,
  focusManager,
} from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { configured, supabase as db, vault, sessionKey } from "@/integrations/supabase/client";
import { Context, useApp, colors, type Lang, type Theme } from "@/state/session";
import { check, inspectAccount } from "@/services/account";
import { Gate } from "@/screens/Auth";
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ padding: 36, flex: 1, justifyContent: "center", backgroundColor: "#F4EEE2" }}>
      <Text>Rovuma GO · Ocorreu um erro. / Something went wrong.</Text>
      <Button title="Repetir / Retry" onPress={retry} />
    </View>
  );
}
export default function Root() {
  const [loaded, fontError] = useFonts({
    Archivo: Archivo_400Regular,
    ArchivoBold: Archivo_800ExtraBold,
    Serif: InstrumentSerif_400Regular_Italic,
    Mono: JetBrainsMono_400Regular,
  });
  const [id, set] = useState<string | null>(configured ? null : "");
  const landingRef = useRef(false);
  const last = useRef<string | null>(null);
  const [broken, fail] = useState(false);
  useEffect(() => {
    if (!configured) return;
    let active = true;
    const timeout = setTimeout(() => {
      if (active) fail(true);
    }, 30000);
    const sub = db.auth.onAuthStateChange((event, session) => {
      if (active) {
        clearTimeout(timeout);
        const next = session?.user.id ?? "";
        if (next !== last.current) landingRef.current = !!next && event === "SIGNED_IN";
        last.current = next;
        set(next);
        fail(false);
      }
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      sub.data.subscription.unsubscribe();
    };
  }, []);
  if (!configured)
    return (
      <View style={{ flex: 1, padding: 34, justifyContent: "center", backgroundColor: "#F4EEE2" }}>
        <Text>Rovuma GO · Configuração indisponível / Service configuration unavailable</Text>
      </View>
    );
  if (broken)
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Button
          title="Limpar sessão / Clear session"
          onPress={async () => {
            try {
              await vault.removeItem(sessionKey);
              set("");
              fail(false);
            } catch {
              Alert.alert("Rovuma GO", "Falha ao limpar a sessão. / Could not clear session.");
            }
          }}
        />
      </View>
    );
  if (id === null || (!loaded && !fontError)) return <ActivityIndicator style={{ flex: 1 }} />;
  return (
    <SafeAreaProvider>
      <Boundary key={id} id={id} landingRef={landingRef} />
    </SafeAreaProvider>
  );
}
type SessionProps = { id: string; landingRef: { current: boolean } };
function Boundary({ id, landingRef }: SessionProps) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 60000, gcTime: 300000, refetchOnReconnect: true },
          mutations: { retry: false },
        },
      }),
  );
  useEffect(() => () => client.clear(), [client]);
  return (
    <QueryClientProvider client={client}>
      <Session id={id} landingRef={landingRef} />
    </QueryClientProvider>
  );
}
function Session({ id, landingRef }: SessionProps) {
  const net = useNetworkState(),
    online = net.isConnected !== false && net.isInternetReachable !== false;
  const [lang, language] = useState<Lang>("pt"),
    [theme, mode] = useState<Theme>("system"),
    [reduced, reduce] = useState(true),
    [locking, lock] = useState(false);
  const system = useColorScheme(),
    dark = theme === "dark" || (theme === "system" && system === "dark");
  const [active, foreground] = useState(AppState.currentState !== "background");
  const identity = useQuery({
    queryKey: ["identity", id],
    queryFn: () => inspectAccount(id),
    enabled: !!id && online,
    staleTime: 0,
    retry: false,
    refetchInterval: 180000,
  });

  useEffect(() => {
    void vault
      .getItem("settings")
      .then((v) => {
        if (v) {
          const [l, m] = v.split("/");
          language(l === "en" ? "en" : "pt");
          if (m === "dark" || m === "light" || m === "system") mode(m);
        }
      })
      .catch(() => {});
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce);
    const motion = AccessibilityInfo.addEventListener("reduceMotionChanged", reduce);
    const subscription = AppState.addEventListener("change", (s) => {
      foreground(s === "active");
      focusManager.setFocused(s === "active");
    });
    return () => {
      motion.remove();
      subscription.remove();
    };
  }, []);
  useEffect(() => {
    onlineManager.setOnline(online);
    if (id && online && active) void db.auth.startAutoRefresh();
    else void db.auth.stopAutoRefresh();
    return () => {
      void db.auth.stopAutoRefresh();
    };
  }, [active, online, id]);
  const save = (l: Lang, m: Theme) => {
    language(l);
    mode(m);
    void vault.setItem("settings", l + "/" + m).catch(() => {});
  };
  async function logout() {
    if (!id) return true;
    lock(true);
    try {
      check(await db.auth.signOut({ scope: "local" }));
      return true;
    } catch {
      Alert.alert("Rovuma GO", "Não foi possível confirmar a saída. / Unable to confirm sign-out.");
      return false;
    } finally {
      lock(false);
    }
  }
  const data = identity.data;
  const gate = identity.isError || (!online && !data) ? "error" : data?.gate;
  const c = colors[dark ? "dark" : "light"];
  return (
    <Context.Provider
      value={{
        lang,
        theme,
        dark,
        reduced,
        online,
        account: data?.gate === "ready" ? data : null,
        setLang: (l) => save(l, theme),
        setTheme: (m) => save(lang, m),
        logout,
        recheck: () => identity.refetch(),
      }}
    >
      <StatusBar style={dark ? "light" : "dark"} />
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        {locking || (!!id && !gate) ? (
          <ActivityIndicator style={{ flex: 1 }} color={c.brand} />
        ) : id && gate && gate !== "ready" ? (
          <Gate gate={gate} factor={data?.gate === "challenge" ? data.factor.id : undefined} />
        ) : (
          <Routes landingRef={landingRef} />
        )}
        {!active && !!id && (
          <View style={{ position: "absolute", inset: 0, backgroundColor: c.bg }} />
        )}
      </View>
    </Context.Provider>
  );
}
function Routes({ landingRef }: Pick<SessionProps, "landingRef">) {
  const { c, t, reduced, account } = useApp();
  const navigation = useRootNavigationState();
  useEffect(() => {
    if (landingRef.current && account && navigation?.key) {
      landingRef.current = false;
      const path = roleLandingTarget(account);
      if (path === "/me") router.replace(path);
      else router.push(path);
    }
  }, [account, navigation?.key, landingRef]);
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.bg },
        headerTintColor: c.ink,
        contentStyle: { backgroundColor: c.bg },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        title: "Rovuma GO",
        animation: reduced ? "none" : "default",
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t("Início", "Home") }} />
    </Stack>
  );
}
