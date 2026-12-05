import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, type ViewStyle } from "react-native";
import { colors, radius } from "./theme";

export function Skeleton({
  height = 16,
  width = "100%",
  style,
}: {
  height?: number;
  width?: number | string;
  style?: ViewStyle;
}) {
  const [o] = useState(() => new Animated.Value(0.4));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(o, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return (
    <Animated.View style={[s.base, { height, width, opacity: o }, style]} />
  );
}

const s = StyleSheet.create({
  base: { backgroundColor: colors.glassStrong, borderRadius: radius.sm },
});
