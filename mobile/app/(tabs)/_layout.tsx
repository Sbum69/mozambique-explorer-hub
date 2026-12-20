import { Tabs } from "expo-router";
import { Compass, Route, UsersRound, UserRound } from "lucide-react-native";
import { useApp } from "@/state/session";
export default function Layout() {
  const { t, c } = useApp();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.brand,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
        tabBarLabelStyle: { fontFamily: "ArchivoBold", fontSize: 12 },
      }}
    >
      {(
        [
          ["index", t("Explorar", "Explore"), Compass],
          ["plans", t("Roteiros", "Routes"), Route],
          ["people", t("Comunidade", "Community"), UsersRound],
          ["me", t("Conta", "Account"), UserRound],
        ] as const
      ).map(([name, title, Icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color, size }) => <Icon color={color} size={size} /> }}
        />
      ))}
    </Tabs>
  );
}
