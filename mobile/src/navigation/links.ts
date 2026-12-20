import { Linking, Alert } from "react-native";
import { site } from "@/integrations/supabase/client";
import { SUPPORT_EMAIL } from "@/lib/app-info";
export type WebPath =
  | "/settings#privacy"
  | "/settings"
  | "/privacy"
  | "/terms"
  | "/apagar-conta"
  | "/forgot-password"
  | "/precos-e-reembolsos"
  | "/business-register"
  | "/business-dashboard"
  | "/admin"
  | "/news-alerts"
  | "/useful-info"
  | "/culture-history"
  | "/games"
  | "/creditos"
  | "/map"
  | "/itineraries"
  | "/community"
  | "/dashboard"
  | "/gamification"
  | "/bookings"
  | "/preferences";
export async function open(url: string) {
  try {
    if (!url.startsWith("https://") && !url.startsWith("mailto:" + SUPPORT_EMAIL + "?"))
      throw Error();
    await Linking.openURL(url);
  } catch {
    Alert.alert("Rovuma GO", "Não foi possível abrir. / Unable to open.");
  }
}
export function web(path: WebPath) {
  if (site) void open(site + path);
}
export function support(subject: string) {
  void open("mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent(subject));
}
