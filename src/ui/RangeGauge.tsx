import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { colors, levelColor, type, effects } from "./theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  left: number | null;
  usable: number | null;
  size?: number;
  stroke?: number;
  label?: string;
};

export function RangeGauge({
  left,
  usable,
  size = 340,
  stroke = 15,
  label = "KM RESTANTES",
}: Props) {
  // El indicador ocupa solamente la parte superior.
  // La abertura inferior queda disponible para el odómetro.
  const height = size * 0.76;

  const cx = size / 2;
  const cy = size * 0.55;
  const radius = (size - stroke - 20) / 2;

  const circumference = 2 * Math.PI * radius;
  const halfCircumference = circumference / 2;

  const hasData =
    left != null &&
    usable != null &&
    Number.isFinite(left) &&
    Number.isFinite(usable) &&
    usable > 0;

  const remaining = hasData ? Math.max(0, Math.min(1, left / usable)) : 0;

  const color = levelColor(1 - remaining);

  const [anim] = useState(() => new Animated.Value(0));
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = hasData ? remaining : 0;

    const subscription = anim.addListener(({ value }) => {
      setDisplay(value * (usable ?? 0));
    });

    Animated.timing(anim, {
      toValue: target,
      duration: 1200,
      easing: Easing.out(Easing.bezier(0.22, 1, 0.36, 1)),
      useNativeDriver: false,
    }).start();

    return () => {
      anim.removeListener(subscription);
    };
  }, [remaining, usable, hasData, anim]);

  const dashOffset = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [halfCircumference, 0],
  });

  // Graduaciones del tablero.
  const ticks = Array.from({ length: 41 }, (_, index) => {
    const angle = Math.PI + (Math.PI * index) / 40;

    const isMajor = index % 10 === 0;
    const isMedium = index % 5 === 0;

    const innerRadius = radius + stroke / 2 + (isMajor ? 10 : isMedium ? 7 : 5);

    const outerRadius = innerRadius + (isMajor ? 12 : isMedium ? 8 : 5);

    return {
      key: index,
      x1: cx + Math.cos(angle) * innerRadius,
      y1: cy + Math.sin(angle) * innerRadius,
      x2: cx + Math.cos(angle) * outerRadius,
      y2: cy + Math.sin(angle) * outerRadius,
      major: isMajor,
      medium: isMedium,
    };
  });

  return (
    <View
      style={[
        s.wrap,
        {
          width: size,
          height,
        },
      ]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={
        hasData
          ? `${left.toFixed(1)} kilómetros restantes`
          : "Sin datos de autonomía"
      }>
      <Svg width={size} height={height} style={StyleSheet.absoluteFill}>
        {/* Arco de fondo */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={colors.surfaceBorder}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${halfCircumference} ${halfCircumference}`}
          strokeLinecap="round"
          transform={`rotate(180 ${cx} ${cy})`}
        />

        {/* Arco de progreso con iluminación */}
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={hasData ? color : "transparent"}
          strokeWidth={stroke + 7}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${halfCircumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(180 ${cx} ${cy})`}
          opacity={0.16}
        />

        {/* Arco principal */}
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={hasData ? color : "transparent"}
          strokeWidth={stroke - 2}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${halfCircumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(180 ${cx} ${cy})`}
        />

        {/* Graduaciones */}
        {ticks.map((tick) => (
          <Line
            key={tick.key}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={
              tick.major
                ? colors.text
                : tick.medium
                  ? colors.muted
                  : colors.surfaceBorder
            }
            strokeWidth={tick.major ? 2.5 : tick.medium ? 1.8 : 1.2}
            strokeLinecap="round"
            opacity={tick.major ? 0.9 : tick.medium ? 0.7 : 0.55}
          />
        ))}
      </Svg>

      {/* Lectura central */}
      <View style={s.centerInfo}>
        <Text
          style={[s.value, { color: hasData ? color : colors.disabled }]}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {hasData ? display.toFixed(1) : "--"}
        </Text>

        <Text style={s.unit}>KM</Text>

        <Text style={s.label}>{label}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "flex-start",
    position: "relative",
    alignSelf: "center",
  },

  centerInfo: {
    position: "absolute",
    top: "35%",
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },

  value: {
    fontSize: type.hero + 4,
    fontWeight: "700",
    fontFamily: type.lcd,
    letterSpacing: 1,
    ...effects.digitalGlow,
  },

  unit: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 3,
    marginTop: 5,
  },

  label: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: 5,
  },
});
