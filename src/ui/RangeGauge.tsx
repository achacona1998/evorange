import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, levelColor, type } from "./theme";

// Anillo radial del héroe: representa la autonomía restante y se colorea según
// el nivel (verde → ámbar → rojo). `left` son los km restantes y `usable` la
// autonomía utilizable con la reserva ya descontada.
export function RangeGauge({
  left,
  usable,
  size = 210,
  stroke = 16,
  label = "km restantes",
}: {
  left: number | null;
  usable: number | null;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const hasData = left != null;
  const remaining =
    left != null && usable != null && usable > 0
      ? Math.max(0, Math.min(1, left / usable))
      : 0;
  const color = levelColor(1 - remaining);
  const offset = c * (1 - remaining);

  return (
    <View
      style={[s.wrap, { width: size, height: size }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={
        hasData
          ? `${(left as number).toFixed(1)} km restantes`
          : "Sin datos de autonomía"
      }
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.track}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={hasData ? color : "transparent"}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={s.value}>
        {hasData ? (left as number).toFixed(1) : "--"}
      </Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  value: {
    color: colors.text,
    fontSize: type.hero,
    fontWeight: "800",
    lineHeight: type.hero + 4,
  },
  label: { color: colors.muted, fontSize: type.small, marginTop: 2 },
});
