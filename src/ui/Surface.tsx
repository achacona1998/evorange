import React from "react";
import { View, StyleSheet, type ViewStyle } from "react-native";
import { colors, radius, space } from "./theme";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  /** Color de una barra lateral de acento (opcional). */
  accent?: string;
  /** Segundo nivel (fondo ligeramente distinto). */
  tone?: "default" | "alt";
  /** Sin padding interno (para listas de filas). */
  flush?: boolean;
};

// Superficie sólida: sustituye al cristal en tarjetas y filas para ganar
// contraste y legibilidad sobre el gradiente oscuro.
export function Surface({
  children,
  style,
  accent,
  tone = "default",
  flush,
}: Props) {
  return (
    <View
      style={[
        s.wrap,
        {
          backgroundColor: tone === "alt" ? colors.surfaceAlt : colors.surface,
        },
        accent ? { borderLeftColor: accent, borderLeftWidth: 3 } : null,
        style,
      ]}
    >
      <View style={flush ? s.flush : s.content}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: "hidden",
  },
  content: { padding: space.md, gap: space.sm },
  flush: { gap: 0 },
});
