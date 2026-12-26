import React from "react";
import { Tabs } from "expo-router";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { View, Text, Pressable, StyleSheet, type ColorValue } from "react-native";
import { colors, radius, space, effects } from "@/ui/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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

function CustomTabBar(props: any) {
  const { state, descriptors, navigation } = props;
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.tabBarContainer, { paddingBottom: insets.bottom + 8 }]}>
      <View style={s.dock}>
        {state.routes.map((route: any, index: number) => {
          const descriptor = descriptors[route.key];
          const { options } = descriptor;
          // Si href es null, no renderizamos el botón en el dock.
          if (options.href === null) return null;

          const isFocused = state.index === index;
          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
              ? options.title
              : route.name;

          const onPress = () => {
            // CORRECCION: Guardar referencia estable y verificar existencia para evitar crash.
            const nav = navigation || descriptor.navigation;
            if (!nav) return;

            const event = nav.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              nav.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={[
                s.tabItem,
                isFocused ? s.tabItemActive : {},
              ]}>
              <View style={s.iconWrap}>
                {typeof options.tabBarIcon === "function" ? (
                  options.tabBarIcon({
                    focused: isFocused,
                    color: isFocused ? colors.accent : colors.muted,
                    size: 24,
                  })
                ) : (
                  <View style={{ width: 24, height: 24 }} />
                )}
              </View>
              <Text
                style={[
                  s.tabLabel,
                  { color: isFocused ? colors.accent : colors.muted },
                  isFocused && s.tabLabelActive,
                ]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: "transparent" },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        sceneStyle: { backgroundColor: "transparent" },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "TABLERO",
          tabBarIcon: (props) => (
            <TabIcon ios="gauge.with.needle.fill" android="speed" {...props} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "MAPA",
          tabBarIcon: (props) => (
            <TabIcon ios="map.fill" android="map" {...props} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "STATS",
          tabBarIcon: (props) => (
            <TabIcon ios="chart.bar.fill" android="bar_chart" {...props} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "AJUSTES",
          tabBarIcon: (props) => (
            <TabIcon ios="gearshape.fill" android="settings" {...props} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          href: null, // Oculto del dock pero accesible si se necesita
        }}
      />
    </Tabs>
  );
}

const s = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: space.md,
    backgroundColor: "transparent",
  },
  dock: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    justifyContent: "space-around",
    alignItems: "center",
  },
  tabItem: {
    flex: 1,
    height: 58,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    marginHorizontal: 2,
  },
  tabItemActive: {
    backgroundColor: colors.backgroundSecondary,
  },
  iconWrap: { height: 26, justifyContent: "center" },
  tabLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  tabLabelActive: {
    ...effects.digitalGlow,
  },
});
