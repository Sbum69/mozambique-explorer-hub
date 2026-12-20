import { createContext, useContext } from "react";
import type { Account } from "@/services/account";
export type Lang = "pt" | "en";
export type Theme = "light" | "dark" | "system";
export const colors = {
  light: {
    bg: "#F4EEE2",
    card: "#FBF8F2",
    ink: "#0B1512",
    muted: "#4A5650",
    line: "#D6CAB3",
    brand: "#0E4B3B",
    on: "#FFFFFF",
    danger: "#B3261E",
    soft: "#EAE1D0",
  },
  dark: {
    bg: "#0B1512",
    card: "#10201B",
    ink: "#EEF2EC",
    muted: "#A8B8AF",
    line: "#24443A",
    brand: "#3FC1B0",
    on: "#0B1512",
    danger: "#FFAAA3",
    soft: "#1B332B",
  },
};
export type State = {
  lang: Lang;
  theme: Theme;
  dark: boolean;
  online: boolean;
  account: Account | null;
  setLang: (v: Lang) => void;
  setTheme: (v: Theme) => void;
  logout: () => Promise<boolean>;
  recheck: () => Promise<unknown>;
  reduced: boolean;
};
export const Context = createContext<State | null>(null);
export function useApp() {
  const value = useContext(Context);
  if (!value) throw Error("context");
  return {
    ...value,
    uid: value.account?.id ?? "",
    c: colors[value.dark ? "dark" : "light"],
    t: (pt: string, en: string) => (value.lang === "pt" ? pt : en),
  };
}
export function usePersonalPrefs() {
  const { account } = useApp();
  return {
    provinces: account?.provinces ?? [],
    interests: account?.profile.interests ?? [],
    durationDays: account?.profile.duration_days ?? undefined,
  };
}
