import { useData } from "./data";
import { fetchDestinations } from "@/lib/destinations";
import { fetchExperiences } from "@/lib/experiences";
import { fetchCommunityExperiences } from "@/lib/community-experiences";
import { fetchPublicBusinesses } from "@/lib/local-businesses";
import { fetchProvinces } from "@/lib/provinces";
import { useApp } from "@/state/session";
import { formatPrice } from "@/lib/price";
import { router } from "expo-router";
export type Kind = "place" | "experience" | "community" | "business";
export type Item = {
  kind: Kind;
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image?: string | null;
  coords?: [number, number] | null;
  province?: string | null;
  category?: string | null;
  price?: number;
};
export function visit(kind: Kind | "route" | "post", id: string) {
  router.push({ pathname: "/item", params: { kind, id } });
}
export function useProvinces() {
  return useData("provinces", fetchProvinces);
}
export function useDestinations(enabled = true) {
  return useData("places", fetchDestinations, enabled);
}
export function useExperiences(enabled = true) {
  return useData("activities", fetchExperiences, enabled);
}
export function useCatalogue(kind: Kind) {
  const { lang, t } = useApp();
  const d = useDestinations(kind === "place"),
    a = useExperiences(kind === "experience"),
    c = useData("community-activities", fetchCommunityExperiences, kind === "community"),
    b = useData("businesses", fetchPublicBusinesses, kind === "business");
  const q = { place: d, experience: a, community: c, business: b }[kind];
  let items: Item[] = [];
  if (kind === "place")
    items = (d.data ?? []).map((x) => ({
      kind,
      id: x.slug,
      title: x.name,
      subtitle: x.region[lang],
      description: x.description[lang],
      image: x.image,
      coords: x.coords,
      province: x.province,
      category: x.category,
    }));
  if (kind === "experience")
    items = (a.data ?? []).map((x) => ({
      kind,
      id: x.id,
      title: x.title[lang],
      subtitle: [x.host, formatPrice(x.priceMzn, lang)].filter(Boolean).join(" · "),
      description: x.description[lang],
      image: x.image,
      province: x.province,
      category: x.category,
      price: x.priceMzn,
    }));
  if (kind === "community")
    items = (c.data ?? [])
      .filter((x) => x.active && x.status === "approved")
      .map((x) => ({
        kind,
        id: x.id,
        title: x.title[lang],
        subtitle: x.provinceName[lang] + " · " + t("Grátis", "Free"),
        description: x.description[lang],
        image: x.imagePath ? x.imageUrl : null,
        coords: pair(x.lat, x.lng),
        province: x.provinceCode,
        category: x.category,
      }));
  if (kind === "business")
    items = (b.data ?? []).map((x) => ({
      kind,
      id: x.id,
      title: x.name,
      subtitle: [
        x.category?.[lang],
        x.province?.[lang],
        x.verified ? t("Verificado", "Verified") : null,
      ]
        .filter(Boolean)
        .join(" · "),
      description: [x.description, x.address, x.district, x.phone, x.email]
        .filter(Boolean)
        .join("\n"),
      image: x.image,
      coords: pair(x.lat, x.lng),
      province: x.province?.[lang],
      category: x.category?.[lang],
    }));
  return { items, q };
}
function pair(a: number | null, b: number | null): [number, number] | null {
  return a !== null && b !== null ? [a, b] : null;
}
