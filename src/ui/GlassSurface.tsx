import React from "react";
import { View, StyleSheet, Platform, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { colors, radius, space } from "./theme";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  blur?: boolean;
  intensity?: number;
};

// Vidrio simulado por defecto; blur real sólo donde se pida (superficies clave).
export function GlassSurface({
  children,
  style,
  blur = false,
  intensity = 24,
}: Props) {
  return (
    <View style={[s.wrap, style]}>
      {blur && Platform.OS !== "android" && (
        <BlurView
          intensity={intensity}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      )}
      {blur && Platform.OS === "android" && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.glassStrong },
          ]}
        />
      )}
      <View style={s.tint} pointerEvents="none" />
      <View style={s.highlight} pointerEvents="none" />
      <View style={s.content}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  tint: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.glass,
  },
  highlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.glassHighlight,
  },
  content: { padding: space.md, gap: space.sm },
});
