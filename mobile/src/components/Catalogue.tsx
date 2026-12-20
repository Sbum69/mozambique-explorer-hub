import { useState } from "react";
import { Pressable, Share, Platform, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Heart, MapPin, Share2 } from "lucide-react-native";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { Box, Btn, Row, Txt, Picture, Choice } from "./ui";
import {
  fetchMyFavorites,
  addFavoriteRow,
  removeFavoriteRow,
  type FavoriteType,
} from "@/lib/favorites";
import { hasValidCoords, directionsUrls } from "@/lib/visits";
import { formatCoords } from "@/lib/atlas";
import { open } from "@/navigation/links";
import { type Item, visit, type Kind } from "@/hooks/catalogue";
import { site } from "@/integrations/supabase/client";
export function Kinds({
  value,
  on,
  map = false,
}: {
  value: Kind;
  on: (v: Kind) => void;
  map?: boolean;
}) {
  const { t } = useApp();
  const keys: Kind[] = map
    ? ["place", "community", "business"]
    : ["place", "experience", "community", "business"];
  const labels = {
    place: t("Destinos", "Places"),
    experience: t("Atividades", "Activities"),
    community: t("Grátis", "Free"),
    business: t("Negócios", "Businesses"),
  };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
    >
      {keys.map((k) => (
        <Choice key={k} label={labels[k]} active={k === value} on={() => on(k)} />
      ))}
    </ScrollView>
  );
}
export function Filters({
  options,
  value,
  on,
}: {
  options: string[];
  value: string;
  on: (v: string) => void;
}) {
  const { t } = useApp();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
    >
      {["", ...new Set(options.filter(Boolean))].map((k) => (
        <Choice key={k} active={k === value} label={k || t("Tudo", "All")} on={() => on(k)} />
      ))}
    </ScrollView>
  );
}
export function Tile({ item }: { item: Item }) {
  const { c } = useApp();
  return (
    <Pressable
      onPress={() => visit(item.kind, item.id)}
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.76 : 1 })}
    >
      <Box>
        <Picture source={item.image} />
        <Txt kind="tag">{item.subtitle}</Txt>
        <Row>
          <View style={{ flex: 1 }}>
            <Txt kind="title">{item.title}</Txt>
          </View>
          <MapPin size={20} color={c.brand} />
        </Row>
        <Txt kind="note" lines={3}>
          {item.description}
        </Txt>
      </Box>
    </Pressable>
  );
}
export function Favorite({ id, type }: { id: string; type: FavoriteType }) {
  const { uid, t, c } = useApp();
  const q = useData("favorites", fetchMyFavorites, !!uid);
  const { busy, run } = useAction();
  const on = q.data?.some((r) => r.id === id && r.type === type);
  return (
    <Btn
      tone="plain"
      icon={<Heart size={20} color={c.brand} fill={on ? c.brand : "transparent"} />}
      label={on ? t("Remover dos favoritos", "Unsave") : t("Guardar", "Save")}
      disabled={busy || (!!uid && !q.data)}
      on={() =>
        uid
          ? run(() => (on ? removeFavoriteRow : addFavoriteRow)({ type, id }))
          : router.push("/me")
      }
    />
  );
}
export function ShareItem({ title, path }: { title: string; path: string }) {
  const { t, c } = useApp();
  return (
    <Btn
      tone="plain"
      icon={<Share2 size={20} color={c.brand} />}
      label={t("Partilhar", "Share")}
      on={() => void Share.share({ message: title + "\n" + site + path }).catch(() => {})}
    />
  );
}
export function DirectionsButtons({ point }: { point?: [number, number] | null }) {
  const { t } = useApp();
  const [shown, set] = useState(false);
  if (!hasValidCoords(point) || point[0] === 0 || point[1] === 0) return null;
  const urls = directionsUrls(point);
  return (
    <>
      <Txt kind="tag">{formatCoords(...point)}</Txt>
      <Btn tone="plain" label={t("Direções", "Directions")} on={() => set(!shown)} />
      {shown && (
        <Row>
          {Platform.OS === "ios" && <Btn label="Apple Maps" on={() => open(urls.apple)} />}
          <Btn label="Google Maps" on={() => open(urls.google)} />
          <Btn label="Waze" on={() => open(urls.waze)} />
        </Row>
      )}
    </>
  );
}
