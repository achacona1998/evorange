import React, { useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  Text,
  View,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { colors, glass, neu, radius, space, type, veil } from "./theme";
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
  // El rol solo define el color del vidrio; el resto es idéntico en todos.
  const role =
    kind === "danger"
      ? glass.danger
      : kind === "primary"
        ? glass.primary
        : glass.neutral;
  const textColor = kind === "ghost" || kind === "soft" ? colors.text : "#fff";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: "rgba(255,255,255,0.10)" }}
      style={({ pressed }) => [
        s.btnWrap,
        { borderColor: role.border, boxShadow: pressed ? neu.outSm : neu.out },
        pressed && s.pressed,
      ]}>
      {({ pressed }) => (
        <LinearGradient
          colors={[role.tintFrom, role.tintTo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.btn, small && s.btnSm]}>
          {/* Velo interior: asegura el contraste del texto sobre el vidrio. */}
          <View pointerEvents="none" style={s.btnVeil} />
          {/* Línea de luz superior del vidrio. */}
          <View pointerEvents="none" style={s.btnHighlight} />
          <Text style={[s.btnText, small && s.btnTextSm, { color: textColor }]}>
            {label}
          </Text>
          {/* Al pulsar, el botón se hunde (neumorfismo). */}
          {pressed ? <View pointerEvents="none" style={s.btnInset} /> : null}
        </LinearGradient>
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
  icon,
}: {
  label: string;
  value: string;
  size?: "md" | "sm";
  icon?: { ios: SFSymbol; android: AndroidSymbol };
}) => (
  <Surface>
    <View style={s.tileLabelRow}>
      {icon ? (
        <SymbolView
          name={{ ios: icon.ios, android: icon.android, web: icon.android }}
          tintColor={colors.muted}
          size={14}
        />
      ) : null}
      <Text style={s.muted}>{label}</Text>
    </View>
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
      {
        borderColor: active ? colors.accent2 : glass.neutral.border,
        // Activo o pulsado: hundido; en reposo: elevado (neumorfismo).
        boxShadow: active || pressed ? neu.inSm : neu.outSm,
      },
    ]}>
    {({ pressed }) => (
      <LinearGradient
        colors={
          active
            ? [glass.primary.tintFrom, glass.primary.tintTo]
            : [glass.neutral.tintFrom, glass.neutral.tintTo]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.chipInner}>
        {/* Línea de luz superior del vidrio. */}
        <View pointerEvents="none" style={s.chipHighlight} />
        <Text style={[s.chipText, active && { color: colors.accent2 }]}>
          {label}
        </Text>
        {pressed && !active ? (
          <View pointerEvents="none" style={s.chipInset} />
        ) : null}
      </LinearGradient>
    )}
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
    style={({ pressed }) => [
      s.iconBtn,
      { boxShadow: pressed ? neu.inSm : neu.outSm },
    ]}>
    {({ pressed }) => (
      <LinearGradient
        colors={[glass.neutral.tintFrom, glass.neutral.tintTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.iconBtnInner}>
        {/* Línea de luz superior del vidrio. */}
        <View pointerEvents="none" style={s.iconHighlight} />
        <View pointerEvents="none" style={s.iconVeil} />
        <SymbolView
          name={{ ios, android, web: android }}
          tintColor={color}
          size={size}
        />
        {pressed ? <View pointerEvents="none" style={s.iconInset} /> : null}
      </LinearGradient>
    )}
  </Pressable>
);

// Bloque plegable: cabecera pulsable con título y chevron y contenido con altura
// animada (misma curva de aceleración que el resto de la UI). Cerrado por
// defecto para evitar pantallas interminables.
export const Collapsible = ({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [bodyH, setBodyH] = useState(0);
  const [anim] = useState(() => new Animated.Value(defaultOpen ? 1 : 0));
  const toggle = () => {
    const to = open ? 0 : 1;
    setOpen(!open);
    Animated.timing(anim, {
      toValue: to,
      duration: 280,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  };
  const rotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "90deg"],
  });
  return (
    <Surface flush>
      <Pressable
        onPress={toggle}
        android_ripple={{ color: "rgba(255,255,255,0.06)" }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        style={({ pressed }) => [s.colHead, pressed && { opacity: 0.9 }]}>
        <Text style={s.colTitle}>{title}</Text>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <SymbolView
            name={{
              ios: "chevron.right",
              android: "chevron_right",
              web: "chevron_right",
            }}
            tintColor={colors.muted}
            size={18}
          />
        </Animated.View>
      </Pressable>
      <Animated.View
        style={{
          height: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, bodyH],
          }),
          opacity: anim,
          overflow: "hidden",
        }}>
        <View
          onLayout={(e) => setBodyH(e.nativeEvent.layout.height)}
          style={s.colBody}>
          {children}
        </View>
      </Animated.View>
    </Surface>
  );
};

export const s = StyleSheet.create({
  screen: { flex: 1, padding: space.md, gap: space.sm },
  // Botón de vidrio: el relieve va en el contenedor; el vidrio se recorta a las
  // esquinas. El borde/boxShadow se pasan por rol desde el componente.
  btnWrap: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: "hidden",
    boxShadow: neu.out,
  },
  btn: {
    paddingVertical: 18,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnSm: { paddingVertical: 11, paddingHorizontal: space.sm },
  // Línea de luz superior del vidrio.
  btnHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.glassHighlight,
  },
  // Velo interior: capa oscura translúcida que da contraste al texto.
  btnVeil: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: veil,
  },
  // Al pulsar, el botón se "hunde": sombra interior sobre el vidrio.
  btnInset: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.md,
    boxShadow: neu.in,
  },
  neuOut: { boxShadow: neu.out },
  neuIn: { boxShadow: neu.in },
  btnText: { color: "#fff", fontSize: type.label, fontWeight: "700" },
  btnTextSm: { fontSize: type.small },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: "hidden",
    boxShadow: neu.outSm,
  },
  iconBtnInner: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  iconHighlight: {
    position: "absolute",
    top: 1,
    left: 8,
    right: 8,
    height: 1,
    backgroundColor: colors.glassHighlight,
  },
  iconVeil: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: veil,
  },
  iconInset: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 999,
    boxShadow: neu.inSm,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  tileLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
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
    borderColor: glass.neutral.border,
    borderRadius: 999,
    overflow: "hidden",
    boxShadow: neu.outSm,
  },
  chipInner: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
    alignItems: "center",
  },
  chipHighlight: {
    position: "absolute",
    top: 1,
    left: space.md,
    right: space.md,
    height: 1,
    backgroundColor: colors.glassHighlight,
  },
  chipInset: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 999,
    boxShadow: neu.inSm,
  },
  chipText: { color: colors.text, fontWeight: "600" },
  // Cabecera y cuerpo del bloque plegable.
  colHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    padding: space.md,
  },
  colTitle: { color: colors.text, fontSize: type.body, fontWeight: "700" },
  colBody: {
    paddingHorizontal: space.md,
    paddingBottom: space.md,
    gap: space.sm,
  },
  // Pulsación: el botón se hunde (relieve reducido + escala leve).
  pressed: {
    opacity: 0.96,
    transform: [{ scale: 0.98 }],
  },
});
