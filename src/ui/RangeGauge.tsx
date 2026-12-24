import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, levelColor, type, neu } from "./theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Anillo radial neumórfico: representa la autonomía restante con estética de consola.
export function RangeGauge({
  left,
  usable,
  size = 220,
  stroke = 14,
  label = "KM RESTANTES",
}: {
  left: number | null;
  usable: number | null;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const r = (size - stroke - 30) / 2; // un poco más pequeño para dejar margen al relieve
  const c = 2 * Math.PI * r;
  const hasData = left != null;
  const remaining =
    left != null && usable != null && usable > 0
      ? Math.max(0, Math.min(1, left / usable))
      : 0;
  const color = levelColor(1 - remaining);

  const [anim] = useState(() => new Animated.Value(0));
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const sub = anim.addListener(({ value }) => {
      setDisplay(value * (usable ?? 0));
    });
    Animated.timing(anim, {
      toValue: remaining,
      duration: 1200,
      easing: Easing.out(Easing.bezier(0.22, 1, 0.36, 1)),
      useNativeDriver: false,
    }).start();
    return () => anim.removeListener(sub);
  }, [remaining, usable, anim]);

  const dashoffset = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [c, 0],
  });

  return (
    <View
      style={[s.wrap, { width: size, height: size }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={
        hasData
          ? `${(left as number).toFixed(1)} km restantes`
          : "Sin datos de autonomía"
      }>
      {/* El Anillo Neumórfico Exterior */}
      <View
        style={[
          s.gaugeBase,
          {
            width: size - 20,
            height: size - 20,
            borderRadius: (size - 20) / 2,
            boxShadow: neu.out as any,
          },
        ]}
      />

      {/* SVG para el arco de luz neón */}
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {/* Track oscuro */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(0,0,0,0.3)"
          strokeWidth={stroke}
          fill="none"
        />
        {/* Arco de luz (Glow) */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={hasData ? color : "transparent"}
          strokeWidth={stroke + 2}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          opacity={0.3}
        />
        {/* Arco principal (Luz fuerte) */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={hasData ? color : "transparent"}
          strokeWidth={stroke - 4}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={s.centerInfo}>
        <Text style={s.value}>{hasData ? display.toFixed(1) : "--"}</Text>
        <Text style={s.label}>{label}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  gaugeBase: {
    position: "absolute",
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.02)",
  },
  centerInfo: { alignItems: "center" },
  value: {
    color: colors.accent,
    fontSize: type.hero,
    fontWeight: "800",
    fontFamily: "System", // TODO: Usar fuente LCD real si está disponible
    textShadowColor: "rgba(0, 242, 255, 0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  label: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: -4,
  },
});
