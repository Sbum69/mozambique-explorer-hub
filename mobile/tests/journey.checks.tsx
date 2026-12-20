import { renderRouter, fireEvent, screen, waitFor } from "expo-router/testing-library";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Context, type State } from "@/state/session";
import Discover from "../app/(tabs)/index";
import Item from "../app/item";
import { fetchDestinations } from "@/lib/destinations";
jest.mock("@/integrations/supabase/client", () => ({
  configured: true,
  backend: "https://staging.invalid",
  supabase: {},
}));
jest.mock("@/lib/destinations", () => ({ fetchDestinations: jest.fn() }));
jest.mock("@/lib/experiences", () => ({ fetchExperiences: async () => [] }));
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("expo-location", () => ({}));
jest.mock("lucide-react-native", () => new Proxy({}, { get: () => () => null }));
jest.mock("@/services/media", () => ({}));
jest.mock("expo-print", () => ({}));
const guest: State = {
  lang: "en",
  theme: "system",
  dark: false,
  online: true,
  account: null,
  setLang: jest.fn(),
  setTheme: jest.fn(),
  logout: jest.fn(),
  recheck: jest.fn(),
  reduced: true,
};
test("guest filters the catalogue and opens the exact live record through the router", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const rows: Awaited<ReturnType<typeof fetchDestinations>> = ["first", "second"].map((slug) => ({
    id: slug,
    slug,
    name: slug,
    description: { pt: slug, en: "Story for " + slug },
    region: { pt: "Região", en: "Region" },
    province: "a",
    category: null,
    thumbnail: "",
    card: "",
    image: "",
    coords: [0, 0],
    highlights: [],
  }));
  jest.mocked(fetchDestinations).mockResolvedValue(rows);
  const app = await renderRouter(
    { index: Discover, item: Item },
    {
      initialUrl: "/",
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>
          <Context.Provider value={guest}>{children}</Context.Provider>
        </QueryClientProvider>
      ),
    },
  );
  await screen.findByText("first");
  await fireEvent.changeText(screen.getByLabelText("Search by name, region or topic"), "second");
  expect(screen.queryByText("first")).toBeNull();
  await fireEvent.press(screen.getByText("second"));
  await waitFor(() => expect(app.getPathname()).toBe("/item"));
  expect(app.getSearchParams()).toMatchObject({ kind: "place", id: "second" });
  expect(await screen.findByText("Story for second")).toBeTruthy();
  expect(screen.queryByText("Directions")).toBeNull();
  client.clear();
});
