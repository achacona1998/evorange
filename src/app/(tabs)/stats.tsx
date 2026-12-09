import React from "react";
import { View, ScrollView } from "react-native";
import { Card, EmptyState, Muted, StatTile, s } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { colors, space } from "@/ui/theme";
import { useCalibrations, useCharges, useTrips } from "@/state/queries";

export default function Stats() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: calibrations = [] } = useCalibrations();
  const { data: trips = [] } = useTrips();

  const closed = charges
    .filter((c) => c.closedAt)
    .slice(0, 10)
    .reverse();
  const max = Math.max(1, ...closed.map((c) => c.kmTotal));
  const avg = closed.length
    ? closed.reduce((a, c) => a + c.kmTotal, 0) / closed.length
    : 0;

  const speeds = trips
    .filter((t) => t.endedAt != null && t.distanceKm > 0)
    .map((t) => t.distanceKm / ((t.endedAt! - t.startedAt) / 3_600_000))
    .filter((v) => Number.isFinite(v) && v > 0 && v < 200);
  const avgSpeed = speeds.length
    ? speeds.reduce((a, v) => a + v, 0) / speeds.length
    : 0;

  const trend = calibrations.slice(0, 10).reverse();
  const tMin = trend.length ? Math.min(...trend.map((c) => c.rangeResult)) : 0;
  const tMax = trend.length ? Math.max(...trend.map((c) => c.rangeResult)) : 0;
  const tSpan = Math.max(0.1, tMax - tMin);

  if (isLoading) {
    return (
      <View style={s.screen}>
        <Skeleton height={96} />
        <Skeleton height={96} />
        <Skeleton height={180} />
        <Skeleton height={180} />
      </View>
    );
  }

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: space.sm, paddingBottom: 40 }}
    >
      <StatTile
        label={"Promedio de km por carga (últimas " + closed.length + ")"}
        icon={{ ios: "chart.bar.fill", android: "bar_chart" }}
        value={avg.toFixed(1) + " km"}
      />
      <StatTile
        label={"Velocidad media (" + speeds.length + " viajes)"}
        icon={{ ios: "speedometer", android: "speed" }}
        value={speeds.length ? avgSpeed.toFixed(1) + " km/h" : "—"}
      />
      <Card>
        <Muted>Km por carga</Muted>
        {closed.length ? (
          <>
            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-end",
                height: 140,
                gap: 6,
              }}
            >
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
            <Muted>
              Cada barra es una carga, de la más antigua (izq.) a la más
              reciente (der.). Máximo: {max.toFixed(1)} km.
            </Muted>
          </>
        ) : (
          <Muted>Aún no hay cargas cerradas.</Muted>
        )}
      </Card>
      {trend.length ? (
        <Card>
          <Muted>Tendencia de autonomía estimada</Muted>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              height: 120,
              gap: 8,
            }}
          >
            {trend.map((c) => (
              <View
                key={c.id}
                style={{
                  flex: 1,
                  height: ((c.rangeResult - tMin) / tSpan) * 100 + 6,
                  backgroundColor: colors.accent2,
                  borderRadius: 4,
                }}
              />
            ))}
          </View>
          <Muted>
            Cada barra es una calibración (más antigua → más reciente).{" "}
            {tMin.toFixed(1)} – {tMax.toFixed(1)} km ({trend.length} muestras)
          </Muted>
        </Card>
      ) : (
        <EmptyState text="Aún no hay calibraciones registradas." />
      )}
    </ScrollView>
  );
}
