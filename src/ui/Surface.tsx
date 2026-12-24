import React from "react";
import { View, StyleSheet, type ViewStyle } from "react-native";
import { colors, radius, space, neu } from "./theme";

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

// Superficie sólida neumórfica: sustituye al cristal para ganar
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
          boxShadow: neu.out as any,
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
  },
  content: { padding: space.md, gap: space.sm },
  flush: { gap: 0 },
});
