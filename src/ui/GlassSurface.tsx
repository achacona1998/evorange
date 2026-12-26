import React from "react";
import {
  View,
  StyleSheet,
  Platform,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { colors, radius, space } from "./theme";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  blur?: boolean;
  intensity?: number;
};

// Superficie con transparencia Dark Automotive.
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
            { backgroundColor: colors.surface },
          ]}
        />
      )}
      <View style={s.content}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  content: { padding: space.md, gap: space.sm },
});
