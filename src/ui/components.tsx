import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { colors, neu, radius, space, type } from "./theme";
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
  size = "md",
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "danger" | "ghost" | "soft";
  size?: "md" | "sm";
}) => {
  const small = size === "sm";
  if (kind === "ghost" || kind === "soft") {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        android_ripple={{ color: "rgba(255,255,255,0.10)" }}
        style={({ pressed }) => [
          s.btnBase,
          small && s.btnBaseSm,
          kind === "soft" ? s.soft : s.ghost,
          pressed ? s.neuIn : s.neuOut,
        ]}
      >
        <Text style={[s.btnText, small && s.btnTextSm]}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.btnWrap, pressed && s.pressed]}
    >
      {({ pressed }) => (
        <>
          <LinearGradient
            colors={
              kind === "danger"
                ? [colors.crit, "#b3403f"]
                : [colors.accent, colors.accent2]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[s.btn, small && s.btnSm]}
          >
            <Text style={[s.btnText, small && s.btnTextSm]}>{label}</Text>
          </LinearGradient>
          {pressed ? <View pointerEvents="none" style={s.btnInset} /> : null}
        </>
      )}
    </Pressable>
  );
};

export const Muted = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.muted}>{children}</Text>
);

export const StatTile = ({
  label,
  value,
  size = "md",
}: {
  label: string;
  value: string;
  size?: "md" | "sm";
}) => (
  <Surface>
    <Text style={s.muted}>{label}</Text>
    <Text style={size === "sm" ? s.bigSm : s.big}>{value}</Text>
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
    ]}
  >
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
    style={({ pressed }) => [s.iconBtn, pressed ? s.neuInSm : s.neuOutSm]}
  >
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
  btnSm: { paddingVertical: 11, paddingHorizontal: space.sm },
  // Al pulsar, el primario se "hunde": sombra interior sobre el degradado.
  btnInset: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.md,
    boxShadow: neu.in,
  },
  // Secundarios (neumórficos).
  btnBase: {
    paddingVertical: 18,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnBaseSm: { paddingVertical: 11, paddingHorizontal: space.sm },
  soft: {
    backgroundColor: colors.control,
    borderColor: colors.surfaceBorder,
    borderWidth: 1,
  },
  ghost: {
    backgroundColor: colors.control,
    borderColor: colors.glassBorder,
    borderWidth: 1,
  },
  neuOut: { boxShadow: neu.out },
  neuOutSm: { boxShadow: neu.outSm },
  neuIn: { boxShadow: neu.in },
  neuInSm: { boxShadow: neu.inSm },
  btnText: { color: "#fff", fontSize: type.label, fontWeight: "700" },
  btnTextSm: { fontSize: type.small },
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
  muted: { color: colors.muted, fontSize: type.small },
  sectionTitle: {
    color: colors.muted,
    fontSize: type.caption,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: space.sm,
  },
  big: { color: colors.text, fontSize: type.big, fontWeight: "800" },
  bigSm: { color: colors.text, fontSize: type.title, fontWeight: "800" },
  text: { color: colors.text, fontSize: type.body },
  chip: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.control,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
  },
  chipText: { color: colors.text, fontWeight: "600" },
  // Pulsación del botón primario: se hunde (menos relieve + escala leve).
  pressed: {
    opacity: 0.96,
    transform: [{ scale: 0.98 }],
    boxShadow: neu.outSm,
  },
});
