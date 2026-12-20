import { useLocalSearchParams } from "expo-router";
import { Activity } from "@/screens/Activity";
import { Itinerary } from "@/screens/Itinerary";
import { Post } from "@/screens/Post";
import { Page, Txt } from "@/components/ui";
import { slug, uuid } from "@/utils/guards";
export default function Item() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  if ((kind === "place" ? slug : uuid).safeParse(id).success) {
    if (kind === "route") return <Itinerary id={id} />;
    if (kind === "post") return <Post id={id} />;
    if (kind === "place" || kind === "experience" || kind === "business" || kind === "community")
      return <Activity kind={kind} id={id} />;
  }
  return (
    <Page>
      <Txt>Indisponível / Unavailable</Txt>
    </Page>
  );
}
