import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, levelColor, type } from "./theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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

  // Progreso animado del arco (0 → 1). Arranca en 0 para que se llene al abrir.
  const [anim] = useState(() => new Animated.Value(0));
  const [display, setDisplay] = useState(0);
  const [pulse] = useState(() => new Animated.Value(0.4));

  // El arco y el número se animan hacia el nuevo valor al cargar/actualizar.
  useEffect(() => {
    const sub = anim.addListener(({ value }) => {
      setDisplay(value * (usable ?? 0));
    });
    Animated.timing(anim, {
      toValue: remaining,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => anim.removeListener(sub);
  }, [remaining, usable, anim]);

  // Halo de aviso: pulso suave cuando la autonomía entra en zona ámbar/roja.
  const warn = hasData && remaining <= 0.3;
  useEffect(() => {
    if (!warn) {
      Animated.timing(pulse, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [warn, pulse]);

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
      {/* Halo que "respira" cuando la autonomía va justa. */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: pulse,
          boxShadow: `0px 0px 42px 8px ${color}`,
        }}
      />
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.track}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={hasData ? color : "transparent"}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={s.value}>
        {hasData ? display.toFixed(1) : "--"}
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
