import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, levelGlow } from "./theme";
import { useRange } from "@/state/queries";

/**
 * Fondo de la app: gradiente azul-grafito. Cuando la autonomía baja, añade un
 * velo cálido (ámbar → rojo) que aparece con una transición suave, avisando del
 * estado sin ser intrusivo. Debe montarse dentro del QueryClientProvider.
 */
export function GradientBackground() {
  const r = useRange();
  const pct = r?.pct ?? 0;
  // Color interpolado entre ámbar y rojo según cuánto se ha consumido.
  const t = Math.max(0, Math.min(1, (pct - 0.7) / 0.3));
  const tint = interpolateGlow(t);

  const [glow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const target = pct <= 0.7 ? 0 : Math.min(1, (pct - 0.7) / 0.3);
    Animated.timing(glow, {
      toValue: target,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [pct, glow]);

  return (
    <>
      <LinearGradient
        colors={[colors.gradTop, colors.gradMid, colors.gradBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: glow }]}>
        <LinearGradient
          colors={["transparent", tint]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </>
  );
}

// Mezcla los dos tonos de aviso (ámbar → rojo) con la misma fórmula que el
// resto de la app, para que el velo acompañe al color del anillo.
function interpolateGlow(t: number): string {
  if (t <= 0) return levelGlow.warn;
  if (t >= 1) return levelGlow.crit;
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  // Canales RGB de warn (#f5b942) y crit (#ef5b5b).
  const r = mix(245, 239);
  const g = mix(185, 91);
  const b = mix(66, 91);
  const a = (0.2 + (0.26 - 0.2) * t).toFixed(3);
  return `rgba(${r},${g},${b},${a})`;
}
