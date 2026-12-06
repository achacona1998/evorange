import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius, space } from "./theme";
import { GlassSurface } from "./GlassSurface";

export const Card = ({
  children,
  blur,
}: {
  children: React.ReactNode;
  blur?: boolean;
}) => <GlassSurface blur={blur}>{children}</GlassSurface>;

export const Btn = ({
  label,
  onPress,
  kind = "primary",
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "danger" | "ghost";
}) => {
  if (kind === "ghost") {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: "rgba(255,255,255,0.12)" }}
        style={({ pressed }) => [s.ghost, pressed && s.pressed]}>
        <Text style={s.btnText}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.btnWrap, pressed && s.pressed]}>
      <LinearGradient
        colors={
          kind === "danger"
            ? [colors.crit, "#b3403f"]
            : [colors.accent, colors.accent2]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.btn}>
        <Text style={s.btnText}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
};

export const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <View style={s.barBg}>
    <View
      style={[
        s.barFill,
        { width: `${Math.round(pct * 100)}%`, backgroundColor: color },
      ]}
    />
  </View>
);

export const Muted = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.muted}>{children}</Text>
);

export const StatTile = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <GlassSurface>
    <Text style={s.muted}>{label}</Text>
    <Text style={s.big}>{value}</Text>
  </GlassSurface>
);

export const Chip = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) => (
  <Pressable
    onPress={onPress}
    android_ripple={{ color: "rgba(255,255,255,0.12)" }}
    style={({ pressed }) => [
      s.chip,
      active && { borderColor: colors.accent2 },
      pressed && s.pressed,
    ]}>
    <Text style={[s.chipText, active && { color: colors.accent2 }]}>
      {label}
    </Text>
  </Pressable>
);

export const EmptyState = ({ text }: { text: string }) => (
  <GlassSurface>
    <Text style={s.muted}>{text}</Text>
  </GlassSurface>
);

export const s = StyleSheet.create({
  screen: { flex: 1, padding: space.md, gap: space.sm },
  btn: { paddingVertical: 18, borderRadius: radius.md, alignItems: "center" },
  btnWrap: { borderRadius: radius.md, overflow: "hidden" },
  btnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  ghost: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    paddingVertical: 18,
    borderRadius: radius.md,
    alignItems: "center",
  },
  muted: { color: colors.muted, fontSize: 14 },
  big: { color: colors.text, fontSize: 40, fontWeight: "800" },
  text: { color: colors.text, fontSize: 16 },
  barBg: {
    height: 14,
    borderRadius: 7,
    backgroundColor: "rgba(255,255,255,0.10)",
    overflow: "hidden",
  },
  barFill: { height: 14, borderRadius: 7 },
  chip: {
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
  },
  chipText: { color: colors.text, fontWeight: "600" },
  pressed: { opacity: 0.85 },
});
