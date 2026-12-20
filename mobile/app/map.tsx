import { useState } from "react";
import { View, Pressable } from "react-native";
import { Image } from "expo-image";
import darkMap from "../assets/mozambique-dark.svg";
import lightMap from "../assets/mozambique-light.svg";
import { useApp } from "@/state/session";
import { useCatalogue, type Kind, visit } from "@/hooks/catalogue";
import { Kinds } from "@/components/Catalogue";
import { Btn, Page, Txt, LinkRow, Result } from "@/components/ui";
import { atlasPoint } from "@/lib/atlas";
import { requestPreciseLocation, type PreciseLocation } from "@/lib/geo";
import { hasValidCoords } from "@/lib/visits";
export default function MapScreen() {
  const { t, c, dark } = useApp();
  const [kind, set] = useState<Kind>("place");
  const { q, items } = useCatalogue(kind);
  const [position, locate] = useState<PreciseLocation | null | undefined>();
  const [busy, wait] = useState(false);
  const pins = items.flatMap((item) => {
    const p = hasValidCoords(item.coords) && atlasPoint(...item.coords);
    return p ? [{ ...p, item }] : [];
  });
  const here = position && atlasPoint(position.lat, position.lng);
  return (
    <Page title={t("Mapa", "Map")} refresh={q.refetch}>
      <Kinds map value={kind} on={set} />
      <View style={{ width: "100%", maxWidth: 420, alignSelf: "center", aspectRatio: 560 / 860 }}>
        <Image
          source={dark ? darkMap : lightMap}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
        />
        {pins.map(({ x, y, item }, i) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            key={item.id}
            onPress={() => visit(kind, item.id)}
            style={{
              position: "absolute",
              left: (x + "%") as "0%",
              top: (y + "%") as "0%",
              width: 48,
              height: 48,
              marginLeft: -24,
              marginTop: -24,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                backgroundColor: c.brand,
                borderRadius: 17,
                padding: 7,
                borderWidth: 2,
                borderColor: c.card,
              }}
            >
              <Txt kind="tag" style={{ color: c.on }}>
                {i + 1}
              </Txt>
            </View>
          </Pressable>
        ))}
        {here && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: (here.x + "%") as "0%",
              top: (here.y + "%") as "0%",
              height: 18,
              width: 18,
              margin: -9,
              backgroundColor: "#2877cc",
              borderWidth: 3,
              borderColor: "white",
              borderRadius: 12,
            }}
          />
        )}
      </View>
      <Txt kind="note">
        {t(
          "Posição única, só neste ecrã. O ponto azul indica onde estás.",
          "One location fix on this screen only. The blue dot marks your position.",
        )}
      </Txt>
      <Btn
        disabled={busy}
        label={t("Onde estou?", "Locate me")}
        on={async () => {
          wait(true);
          locate(await requestPreciseLocation());
          wait(false);
        }}
      />
      {position !== undefined && !here && (
        <Txt>
          {t(
            "Localização indisponível ou fora do mapa.",
            "Location unavailable or outside the map.",
          )}
        </Txt>
      )}
      <Result q={q} empty={!pins.length}>
        {pins.map(({ item }, i) => (
          <LinkRow
            key={item.id}
            label={i + 1 + " · " + item.title}
            on={() => visit(kind, item.id)}
          />
        ))}
      </Result>
      <LinkRow path="/map" label={t("Mapa detalhado no site", "Street map on the web")} />
    </Page>
  );
}
