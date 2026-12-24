import React, { useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  Text,
  View,
  StyleSheet,
  TextInput,
  type TextInputProps,
  Switch,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { colors, glass, neu, radius, space, type } from "./theme";
import { GlassSurface } from "./GlassSurface";
import { Surface } from "./Surface";

import { useRange } from "@/state/queries";

// Tarjeta normal: superficie sólida (contraste). El cristal se reserva al héroe
// con `blur`.
export const Card = ({
  children,
  blur,
  style,
}: {
  children: React.ReactNode;
  blur?: boolean;
  style?: any;
}) =>
  blur ? (
    <GlassSurface blur>{children}</GlassSurface>
  ) : (
    <Surface style={style}>{children}</Surface>
  );

/** Etiqueta de formulario con estilo consistente. */
export const Label = ({
  children,
  dim,
}: {
  children: React.ReactNode;
  dim?: boolean;
}) => <Text style={[s.text, s.label, dim && { opacity: 0.5 }]}>{children}</Text>;

/** Input neumórfico encastrado (inset). */
export const NeuInput = (props: TextInputProps) => (
  <View style={[s.inputWrap, props.editable === false && { opacity: 0.5 }]}>
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[s.input, props.style]}
    />
  </View>
);

/** Fila con interruptor neumórfico. */
export const SwitchRow = ({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) => (
  <View style={s.switchRow}>
    <Text style={s.text}>{label}</Text>
    <View style={s.switchNeu}>
      <Switch
        value={value}
        onValueChange={(v) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onValueChange(v);
        }}
        trackColor={{ false: colors.bg, true: colors.accent + "40" }}
        thumbColor={value ? colors.accent : colors.muted}
      />
    </View>
  </View>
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
  const isPrimary = kind === "primary";
  const isDanger = kind === "danger";
  const isGhost = kind === "ghost";
  const isSoft = kind === "soft";

  const textColor = isPrimary
    ? colors.accent
    : isDanger
      ? colors.crit
      : colors.text;

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        s.btnWrap,
        {
          backgroundColor: colors.surface,
          boxShadow: pressed ? neu.in : neu.out,
        },
        pressed && s.pressed,
      ]}>
      {({ pressed }) => (
        <View style={[s.btn, small && s.btnSm]}>
          <Text
            style={[
              s.btnText,
              small && s.btnTextSm,
              { color: textColor },
              (isGhost || isSoft) && { fontWeight: "500", color: colors.muted },
            ]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

export const Muted = ({ children }: { children: React.ReactNode }) => {
  const r = useRange();
  const isCrit = (r?.pct ?? 0) >= 0.95;
  return (
    <Text style={[s.muted, isCrit && { color: colors.text, opacity: 0.8 }]}>
      {children}
    </Text>
  );
};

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
  <View style={s.tile}>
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
    <Text style={[size === "sm" ? s.bigSm : s.big, s.lcdText]}>{value}</Text>
  </View>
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
    onPress={() => {
      Haptics.selectionAsync();
      onPress?.();
    }}
    style={({ pressed }) => [
      s.chip,
      {
        backgroundColor: colors.surface,
        borderColor: active ? colors.accent : "transparent",
        boxShadow: active || pressed ? neu.inSm : neu.outSm,
      },
    ]}>
    <View style={s.chipInner}>
      <Text style={[s.chipText, active && { color: colors.accent }]}>
        {label}
      </Text>
    </View>
  </Pressable>
);

export const EmptyState = ({ text }: { text: string }) => (
  <Surface style={s.emptyState}>
    <SymbolView
      name={{ ios: "nosign", android: "block" }}
      tintColor={colors.accent + "40"}
      size={32}
    />
    <Text style={[s.muted, { textAlign: "center" }]}>{text}</Text>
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
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress();
    }}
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
    Haptics.selectionAsync();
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
  // Botón neumórfico sólido.
  btnWrap: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  btn: {
    paddingVertical: 18,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnSm: { paddingVertical: 11, paddingHorizontal: space.sm },
  neuOut: { boxShadow: neu.out },
  neuIn: { boxShadow: neu.in },
  btnText: { color: colors.text, fontSize: type.label, fontWeight: "700" },
  btnTextSm: { fontSize: type.small },
  tile: {
    padding: space.md,
    gap: 4,
  },
  lcdText: {
    fontFamily: "System", // TODO: Usar fuente LCD real si está disponible
    color: colors.accent,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    boxShadow: neu.outSm,
  },
  iconBtnInner: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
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
  label: {
    fontSize: type.small,
    color: colors.muted,
    fontWeight: "600",
    marginBottom: -4,
  },
  inputWrap: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    boxShadow: neu.inSm,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.2)",
  },
  input: {
    color: colors.text,
    fontSize: type.body,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: space.xs,
  },
  switchNeu: {
    backgroundColor: colors.bg,
    borderRadius: 20,
    boxShadow: neu.inSm,
    padding: 2,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
  },
  chipInner: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
    alignItems: "center",
  },
  chipText: { color: colors.text, fontWeight: "600" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: space.lg,
    gap: space.sm,
    borderStyle: "dashed",
    borderColor: colors.accent + "20",
  },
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
    opacity: 0.98,
    transform: [{ scale: 0.99 }],
  },
});
