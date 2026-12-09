import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  View,
  StyleSheet,
  Platform,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius, space } from "./theme";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  blur?: boolean;
  intensity?: number;
};

// Vidrio simulado por defecto; blur real sólo donde se pida (superficies clave).
export function GlassSurface({
  children,
  style,
  blur = false,
  intensity = 24,
}: Props) {
  // Ancho medido para poder barrer la luz de un extremo al otro.
  const [w, setW] = useState(0);
  const [sheen] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!blur || !w) return;
    sheen.setValue(0);
    Animated.sequence([
      Animated.delay(180),
      Animated.timing(sheen, {
        toValue: 1,
        duration: 950,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [blur, w, sheen]);
  const tx = sheen.interpolate({
    inputRange: [0, 1],
    outputRange: [-w * 0.45, w * 1.05],
  });

  return (
    <View
      style={[s.wrap, style]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {blur && Platform.OS !== "android" && (
        <BlurView
          intensity={intensity}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      )}
      {blur && Platform.OS === "android" && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.glassStrong },
          ]}
        />
      )}
      <View style={s.tint} pointerEvents="none" />
      <View style={s.highlight} pointerEvents="none" />
      {/* Barrido de luz diagonal: refuerza el acabado de vidrio al montar. */}
      {blur && w > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            s.sheen,
            { transform: [{ translateX: tx }, { rotate: "18deg" }] },
          ]}>
          <LinearGradient
            colors={[
              "transparent",
              "rgba(255,255,255,0.16)",
              "transparent",
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
      <View style={s.content}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  tint: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.glass,
  },
  highlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.glassHighlight,
  },
  sheen: {
    position: "absolute",
    top: -40,
    bottom: -40,
    width: 90,
  },
  content: { padding: space.md, gap: space.sm },
});
