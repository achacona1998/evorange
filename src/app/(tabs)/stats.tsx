import React from "react";
import { View } from "react-native";
import { Card, Muted, StatTile, s } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { colors } from "@/ui/theme";
import { useCharges } from "@/state/queries";

export default function Stats() {
  const { data: charges = [], isLoading } = useCharges();
  const closed = charges
    .filter((c) => c.closedAt)
    .slice(0, 10)
    .reverse();
  const max = Math.max(1, ...closed.map((c) => c.kmTotal));
  const avg = closed.length
    ? closed.reduce((a, c) => a + c.kmTotal, 0) / closed.length
    : 0;

  if (isLoading) {
    return (
      <View style={s.screen}>
        <Skeleton height={96} />
        <Skeleton height={180} />
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <StatTile
        label={"Promedio de km por carga (últimas " + closed.length + ")"}
        value={avg.toFixed(1) + " km"}
      />
      <Card>
        <Muted>Km por carga</Muted>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            height: 140,
            gap: 6,
          }}>
          {closed.map((c) => (
            <View
              key={c.id}
              style={{
                flex: 1,
                height: (c.kmTotal / max) * 130 + 4,
                backgroundColor: colors.accent,
                borderRadius: 4,
              }}
            />
          ))}
        </View>
      </Card>
    </View>
  );
}
