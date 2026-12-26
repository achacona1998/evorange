import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { router, usePathname } from "expo-router";
import { SymbolView } from "expo-symbols";
import { colors, space } from "@/ui/theme";

type TabRoute = "/" | "/map" | "/stats" | "/history";

const items: { label: string; route: TabRoute }[] = [
  { label: "RECORRIDO", route: "/" },
  { label: "MAPA", route: "/map" },
  { label: "STATS", route: "/stats" },
  { label: "HISTORIAL", route: "/history" },
];

export const TAB_HEADER_HEIGHT = 48;
export const TAB_NAVBAR_HEIGHT = 42;

type TabHeaderProps = {
  title: string;
};

export function TabHeader({ title }: TabHeaderProps) {
  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.headerTitle}>{title}</Text>
        <Text style={styles.headerSubtitle}>
          EVORANGE · CONTROL DE AUTONOMÍA
        </Text>
      </View>

      <Pressable
        onPress={() => router.push("/settings")}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Ajustes">
        <SymbolView
          name={{
            ios: "gearshape",
            android: "settings",
            web: "settings",
          }}
          tintColor={colors.text}
          size={23}
        />
      </Pressable>
    </View>
  );
}

export function TabNavbar() {
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  const activeIndex =
    pathname === "/" || pathname.endsWith("/index")
      ? 0
      : pathname.endsWith("/map")
        ? 1
        : pathname.endsWith("/stats")
          ? 2
          : pathname.endsWith("/history")
            ? 3
            : 0;

  const [indicatorPosition] = useState(() => new Animated.Value(activeIndex));

  useEffect(() => {
    Animated.spring(indicatorPosition, {
      toValue: activeIndex,
      stiffness: 180,
      damping: 22,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, indicatorPosition]);

  const translateX = indicatorPosition.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [0, width / 4, width / 2, (width * 3) / 4],
  });

  return (
    <View style={styles.navbar}>
      {items.map((item, index) => {
        const active = activeIndex === index;

        return (
          <Pressable
            key={item.route}
            style={styles.navItem}
            onPress={() => {
              if (!active) router.navigate(item.route as any);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}>
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}

      <Animated.View
        style={[styles.navIndicator, { transform: [{ translateX }] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: TAB_HEADER_HEIGHT,
    paddingHorizontal: space.md,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  headerSubtitle: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 3,
  },
  navbar: {
    height: TAB_NAVBAR_HEIGHT,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    backgroundColor: "transparent",
    borderTopWidth: 0,
    borderBottomWidth: 0,
    marginTop: -space.sm,
  },
  navItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 7,
  },
  navLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  navLabelActive: {
    color: colors.accent,
  },
  navIndicator: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: "25%",
    height: 2,
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
});
