import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { colors, neu, radius, space } from "./theme";
import { GlassSurface } from "./GlassSurface";
import { Surface } from "./Surface";

// Tarjeta normal: superficie sólida (contraste). El cristal se reserva al héroe
// con `blur`.
export const Card = ({
  children,
  blur,
}: {
  children: React.ReactNode;
  blur?: boolean;
}) =>
  blur ? (
    <GlassSurface blur>{children}</GlassSurface>
  ) : (
    <Surface>{children}</Surface>
  );

export const Btn = ({
  label,
  onPress,
  kind = "primary",
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "danger" | "ghost" | "soft";
}) => {
  if (kind === "ghost" || kind === "soft") {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: "rgba(255,255,255,0.10)" }}
        style={({ pressed }) => [
          s.btnBase,
          kind === "soft" ? s.soft : s.ghost,
          pressed ? s.neuIn : s.neuOut,
        ]}>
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
  <Surface>
    <Text style={s.muted}>{label}</Text>
    <Text style={s.big}>{value}</Text>
  </Surface>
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
    android_ripple={{ color: "rgba(255,255,255,0.10)" }}
    style={({ pressed }) => [
      s.chip,
      active && { borderColor: colors.accent2 },
      pressed ? s.neuInSm : s.neuOutSm,
    ]}>
    <Text style={[s.chipText, active && { color: colors.accent2 }]}>
      {label}
    </Text>
  </Pressable>
);

export const EmptyState = ({ text }: { text: string }) => (
  <Surface>
    <Text style={s.muted}>{text}</Text>
  </Surface>
);

// Botón de icono compacto para filas (borrar, editar…). Usa expo-symbols.
export const IconButton = ({
  ios,
  android,
  onPress,
  label,
  color = colors.muted,
  size = 20,
}: {
  ios: SFSymbol;
  android: AndroidSymbol;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
}) => (
  <Pressable
    onPress={onPress}
    hitSlop={10}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={({ pressed }) => [s.iconBtn, pressed ? s.neuInSm : s.neuOutSm]}>
    <SymbolView
      name={{ ios, android, web: android }}
      tintColor={color}
      size={size}
    />
  </Pressable>
);

export const s = StyleSheet.create({
  screen: { flex: 1, padding: space.md, gap: space.sm },
  // Primario (degradado): el relieve va en el contenedor; el degradado se
  // recorta a las esquinas.
  btnWrap: { borderRadius: radius.md, boxShadow: neu.out },
  btn: {
    paddingVertical: 18,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    alignItems: "center",
    overflow: "hidden",
  },
  // Secundarios (neumórficos).
  btnBase: {
    paddingVertical: 18,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    alignItems: "center",
  },
  soft: {
    backgroundColor: colors.surface,
    borderColor: colors.surfaceBorder,
    borderWidth: 1,
  },
  ghost: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.surfaceBorder,
    borderWidth: 1,
  },
  neuOut: { boxShadow: neu.out },
  neuOutSm: { boxShadow: neu.outSm },
  neuIn: { boxShadow: neu.in },
  neuInSm: { boxShadow: neu.inSm },
  btnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  muted: { color: colors.muted, fontSize: 14 },
  sectionTitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: space.sm,
  },
  big: { color: colors.text, fontSize: 40, fontWeight: "800" },
  text: { color: colors.text, fontSize: 16 },
  barBg: {
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.track,
    overflow: "hidden",
  },
  barFill: { height: 14, borderRadius: 7 },
  chip: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
  },
  chipText: { color: colors.text, fontWeight: "600" },
  pressed: { opacity: 0.9 },
});
