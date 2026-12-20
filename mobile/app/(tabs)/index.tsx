import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import logo from "../../assets/icon-transparent-753.png";
import { router } from "expo-router";
import { Map as MapIcon, Bell } from "lucide-react-native";
import { useApp } from "@/state/session";
import { useCatalogue, type Kind } from "@/hooks/catalogue";
import { Kinds, Filters, Tile } from "@/components/Catalogue";
import { Btn, Feed, Field, Row, Txt, Result } from "@/components/ui";
export default function Discover() {
  const { t, c, lang, setLang, uid, online } = useApp();
  const [kind, pick] = useState<Kind>("place"),
    [search, type] = useState(""),
    [category, choose] = useState(""),
    [alpha, sort] = useState(false);
  const { items, q } = useCatalogue(kind);
  const list = items.filter(
    (x) =>
      (!category || category === x.category) &&
      [x.title, x.description, x.subtitle, x.province]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (alpha) list.sort((a, b) => a.title.localeCompare(b.title));
  return (
    <Feed
      items={list}
      refresh={q.refetch}
      render={(item) => <Tile item={item} />}
      empty={<Result q={q} empty />}
      header={
        <View style={{ gap: 15 }}>
          <Row>
            <Image source={logo} style={{ width: 44, height: 44 }} />
            <View style={{ flex: 1 }}>
              <Txt kind="title">Rovuma GO</Txt>
            </View>
            {!!uid && (
              <Btn
                tone="plain"
                icon={<Bell color={c.brand} size={19} />}
                label={t("Avisos", "Inbox")}
                on={() => router.push("/inbox")}
              />
            )}
            <Btn
              tone="plain"
              label={lang === "pt" ? "EN" : "PT"}
              on={() => setLang(lang === "pt" ? "en" : "pt")}
            />
          </Row>
          <View>
            <Txt kind="hero">{t("Explora", "Explore")}</Txt>
            <Txt kind="accent" style={{ color: c.brand, fontSize: 46 }}>
              {t("Moçambique", "Mozambique")}
            </Txt>
          </View>
          {!online && (
            <Txt>{t("Sem ligação · última vista disponível", "Offline · last view available")}</Txt>
          )}
          <Field
            label={t("Pesquisar por nome, região ou tema", "Search by name, region or topic")}
            value={search}
            onChangeText={type}
            clearButtonMode="always"
            returnKeyType="search"
          />
          <Kinds
            value={kind}
            on={(k) => {
              pick(k);
              choose("");
            }}
          />
          {kind !== "place" && (
            <Filters options={items.map((x) => x.category ?? "")} value={category} on={choose} />
          )}
          <Row>
            <Btn
              tone="plain"
              icon={<MapIcon size={20} color={c.brand} />}
              label={t("Mapa", "Map")}
              on={() => router.push("/map")}
            />
            <Btn tone="plain" active={alpha} label="A–Z" on={() => sort(!alpha)} />
            <Btn tone="plain" label={t("Impacto", "Impact")} on={() => router.push("/impact")} />
          </Row>
        </View>
      }
    />
  );
}
