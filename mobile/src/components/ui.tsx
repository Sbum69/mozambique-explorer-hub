import React, { type ReactNode } from "react";
import {
  ScrollView,
  View,
  Pressable,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  type TextInputProps,
  type TextStyle,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { ArrowUpRight, ChevronRight } from "lucide-react-native";
import { useApp } from "@/state/session";
import { safePhoto } from "@/utils/guards";
import { backend } from "@/integrations/supabase/client";
import { web, type WebPath } from "@/navigation/links";
import { creditFor } from "@/lib/photo-credits";
type Kids = { children?: ReactNode };
export function Txt({
  children,
  kind = "body",
  style,
  lines,
}: {
  kind?: "hero" | "title" | "body" | "note" | "tag" | "accent";
  style?: TextStyle;
  lines?: number;
} & Kids) {
  const { c } = useApp();
  const header = kind === "hero" || kind === "title";
  return (
    <Text
      accessibilityRole={header ? "header" : undefined}
      numberOfLines={lines}
      style={[
        {
          color: kind === "note" ? c.muted : kind === "tag" ? c.brand : c.ink,
          fontFamily: header
            ? "ArchivoBold"
            : kind === "tag"
              ? "Mono"
              : kind === "accent"
                ? "Serif"
                : "Archivo",
          fontSize: { hero: 34, title: 22, body: 17, note: 15, tag: 13, accent: 36 }[kind],
          letterSpacing: kind === "tag" ? 1.1 : 0,
          textTransform: kind === "tag" || kind === "hero" ? "uppercase" : "none",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Row({ children }: Kids) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
      {children}
    </View>
  );
}
export function Box({ children }: Kids) {
  const { c } = useApp();
  return (
    <View
      style={{
        backgroundColor: c.card,
        borderRadius: 20,
        padding: 17,
        gap: 12,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      {children}
    </View>
  );
}
export function Btn({
  label,
  on,
  disabled = false,
  tone = "primary",
  active,
  icon,
}: {
  label: string;
  on: () => unknown;
  disabled?: boolean;
  tone?: "primary" | "plain" | "danger";
  active?: boolean;
  icon?: ReactNode;
}) {
  const { c } = useApp();
  const filled = active || tone === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => on()}
      style={({ pressed }) => ({
        minHeight: 49,
        minWidth: 48,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "row",
        gap: 7,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 16,
        backgroundColor: filled ? c.brand : c.soft,
        opacity: disabled ? 0.5 : pressed ? 0.72 : 1,
      })}
    >
      {icon}
      <Txt
        style={{
          textAlign: "center",
          fontFamily: "ArchivoBold",
          fontSize: 16,
          flexShrink: 1,
          color: filled ? c.on : tone === "danger" ? c.danger : c.ink,
        }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
export function Choice({
  label,
  on,
  active,
}: {
  label: string;
  on: () => unknown;
  active: boolean;
}) {
  return <Btn tone="plain" {...{ label, on, active }} />;
}
export function LinkRow({
  label,
  on,
  path,
  note,
}: {
  label: string;
  on?: () => unknown;
  path?: WebPath;
  note?: string;
}) {
  const { c } = useApp();
  const Icon = path ? ArrowUpRight : ChevronRight;
  return (
    <Pressable
      accessibilityRole={path ? "link" : "button"}
      onPress={() => (path ? web(path) : on?.())}
      style={({ pressed }) => ({
        minHeight: 54,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderColor: c.line,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Txt style={{ fontFamily: "ArchivoBold" }}>{label}</Txt>
        {note && <Txt kind="note">{note}</Txt>}
      </View>
      <Icon color={c.brand} size={21} />
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { c } = useApp();
  return (
    <View style={{ gap: 6 }}>
      <Txt kind="note">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        maxLength={120}
        placeholderTextColor={c.muted}
        autoCorrect={false}
        style={{
          color: c.ink,
          backgroundColor: c.card,
          padding: 14,
          minHeight: props.multiline ? 108 : 52,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: c.muted,
          fontSize: 17,
          fontFamily: "Archivo",
          textAlignVertical: props.multiline ? "top" : "center",
        }}
        {...props}
      />
    </View>
  );
}
export function Picture({ source, height = 198 }: { source: unknown; height?: number }) {
  const { reduced } = useApp();
  const src = safePhoto(source, backend);
  if (!src) return null;
  const credit = creditFor(source as string);
  return (
    <View style={{ gap: 4 }}>
      <Image
        source={src}
        style={{ height, borderRadius: 17, width: "100%" }}
        transition={reduced ? 0 : 140}
        cachePolicy="memory"
        contentFit="cover"
      />
      {credit && (
        <Txt kind="note" style={{ fontSize: 12 }}>
          {credit.author} · {credit.license}
        </Txt>
      )}
    </View>
  );
}
export function Page({
  children,
  title,
  refresh,
  tab = false,
}: { title?: string; refresh?: () => Promise<unknown>; tab?: boolean } & Kids) {
  const { c } = useApp();
  const [busy, set] = React.useState(false);
  return (
    <SafeAreaView
      edges={tab ? ["top", "left", "right"] : ["bottom", "left", "right"]}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={tab ? 0 : 88}
      >
        <ScrollView
          refreshControl={
            refresh ? (
              <RefreshControl
                refreshing={busy}
                onRefresh={() => {
                  set(true);
                  void refresh().finally(() => set(false));
                }}
                tintColor={c.brand}
              />
            ) : undefined
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.wrap}
        >
          {title && <Txt kind="hero">{title}</Txt>}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 19,
    paddingTop: 18,
    paddingBottom: 52,
    gap: 16,
  },
});
export function Feed<T>({
  header,
  items,
  render,
  refresh,
  empty,
}: {
  header: ReactNode;
  items: T[];
  render: (row: T) => ReactNode;
  refresh: () => Promise<unknown>;
  empty: ReactNode;
}) {
  const { c } = useApp();
  const [busy, set] = React.useState(false);
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        data={items}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={5}
        windowSize={6}
        refreshing={busy}
        onRefresh={() => {
          set(true);
          void refresh().finally(() => set(false));
        }}
        ListHeaderComponent={<>{header}</>}
        ListEmptyComponent={<>{empty}</>}
        keyExtractor={(item, i) => String((item as { id?: string }).id ?? i)}
        renderItem={({ item }) => <>{render(item)}</>}
        contentContainerStyle={styles.wrap}
      />
    </SafeAreaView>
  );
}
export function Loading() {
  const { c, t } = useApp();
  return (
    <Box>
      <ActivityIndicator accessibilityLabel={t("A carregar", "Loading")} color={c.brand} />
      {[100, 70, 44].map((w) => (
        <View
          key={w}
          style={{
            backgroundColor: c.soft,
            borderRadius: 8,
            width: (w + "%") as "100%",
            height: 15,
          }}
        />
      ))}
    </Box>
  );
}
export function Result({
  q,
  children,
  empty,
}: {
  q: { isPending: boolean; isError: boolean; refetch: () => Promise<unknown> };
  empty?: boolean;
} & Kids) {
  const { t, online } = useApp();
  if (q.isError || (!online && q.isPending))
    return (
      <Box>
        <Txt>
          {online
            ? t("Não foi possível carregar.", "Could not load.")
            : t("Sem ligação.", "Offline.")}
        </Txt>
        <Btn label={t("Atualizar", "Retry")} disabled={!online} on={q.refetch} />
      </Box>
    );
  if (q.isPending) return <Loading />;
  return empty ? <Txt kind="note">{t("Sem resultados.", "No results.")}</Txt> : <>{children}</>;
}
