import { Tabs } from "expo-router";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { type ColorValue } from "react-native";
import { colors } from "@/ui/theme";

// expo-symbols usa SF Symbols en iOS y Material Symbols en Android/Web, por eso
// se pasan los nombres por plataforma.
const TabIcon = ({
  ios,
  android,
  color,
  size,
}: {
  ios: SFSymbol;
  android: AndroidSymbol;
  color: ColorValue;
  size: number;
}) => (
  <SymbolView
    name={{ ios, android, web: android }}
    tintColor={color}
    size={size}
  />
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "transparent" },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        tabBarActiveTintColor: colors.accent2,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: "rgba(13,21,34,0.94)",
          borderTopColor: colors.glassBorder,
        },
        sceneStyle: { backgroundColor: "transparent" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color, size }) => (
            <TabIcon
              ios="house.fill"
              android="home"
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "Historial",
          tabBarIcon: ({ color, size }) => (
            <TabIcon
              ios="clock.fill"
              android="history"
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Estadísticas",
          tabBarIcon: ({ color, size }) => (
            <TabIcon
              ios="chart.bar.fill"
              android="bar_chart"
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Ajustes",
          tabBarIcon: ({ color, size }) => (
            <TabIcon
              ios="gearshape.fill"
              android="settings"
              color={color}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
