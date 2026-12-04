import React from "react";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "./theme";

export function GradientBackground() {
  return (
    <LinearGradient
      colors={[colors.gradTop, colors.gradMid, colors.gradBottom]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.4, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
}
