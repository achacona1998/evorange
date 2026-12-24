import React, { useState } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Card, Chip, EmptyState, Muted, StatTile, s } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { colors, space, neu, radius } from "@/ui/theme";
import { useCalibrations, useCharges, useTrips } from "@/state/queries";
import { parseBands } from "@/domain/speedBands";
import { LinearGradient } from "expo-linear-gradient";
import { Surface } from "@/ui/Surface";

/** Ventana temporal del análisis. */
type Period = "7d" | "30d" | "all";

const PERIODS: { key: Period; label: string }[] = [
  { key: "7d", label: "7 DÍAS" },
  { key: "30d", label: "30 DÍAS" },
  { key: "all", label: "TODO" },
];

/** Corte temporal (ms) del período; `null` = sin corte (todo el histórico). */
const cutoffOf = (p: Period): number | null => {
  if (p === "all") return null;
  const days = p === "7d" ? 7 : 30;
  return Date.now() - days * 24 * 60 * 60 * 1000;
};

/** Duración legible: "45 min" o "3 h 20 min". */
const fmtDur = (ms: number): string => {
  const m = Math.floor(ms / 60_000);
  return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min";
};

/** Etiqueta de banda de velocidad: "30–40 km/h" o "50+ km/h". */
const bandLabel = (k: string): string => {
  const n = Number(k);
  return n >= 50 ? "50+" : n + "–" + (n + 10);
};

export default function Stats() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: calibrations = [] } = useCalibrations();
  const { data: trips = [] } = useTrips();
  const [period, setPeriod] = useState<Period>("all");

  const cutoff = cutoffOf(period);
  const inPeriod = (ts: number) => cutoff == null || ts >= cutoff;

  // Viajes terminados dentro del período (base de los cálculos de actividad).
  const doneTrips = trips.filter(
    (t) => t.endedAt != null && inPeriod(t.startedAt),
  );

  const closed = charges
    .filter((c) => c.closedAt && inPeriod(c.startedAt))
    .slice(0, 10)
    .reverse();
  const max = Math.max(1, ...closed.map((c) => c.kmTotal));
  const avg = closed.length
    ? closed.reduce((a, c) => a + c.kmTotal, 0) / closed.length
    : 0;

  const speeds = doneTrips
    .filter((t) => t.distanceKm > 0)
    .map((t) => t.distanceKm / ((t.endedAt! - t.startedAt) / 3_600_000))
    .filter((v) => Number.isFinite(v) && v > 0 && v < 200);
  const avgSpeed = speeds.length
    ? speeds.reduce((a, v) => a + v, 0) / speeds.length
    : 0;

  // Resumen de actividad del período.
  const totalKm = doneTrips.reduce((a, t) => a + t.distanceKm, 0);
  const totalMs = doneTrips.reduce((a, t) => a + (t.endedAt! - t.startedAt), 0);
  const longest = doneTrips.reduce((a, t) => Math.max(a, t.distanceKm), 0);

  const trend = calibrations
    .filter((c) => inPeriod(c.at))
    .slice(0, 10)
    .reverse();
  const tMin = trend.length ? Math.min(...trend.map((c) => c.rangeResult)) : 0;
  const tMax = trend.length ? Math.max(...trend.map((c) => c.rangeResult)) : 0;
  const tSpan = Math.max(0.1, tMax - tMin);

  // Rendimiento por marcha: km y velocidad media de cada marcha.
  const gearAcc = new Map<string, { km: number; ms: number }>();
  for (const t of doneTrips) {
    const key = t.gear ?? "Sin dato";
    const cur = gearAcc.get(key) ?? { km: 0, ms: 0 };
    cur.km += t.distanceKm;
    cur.ms += t.endedAt! - t.startedAt;
    gearAcc.set(key, cur);
  }
  const gears = [...gearAcc.entries()]
    .map(([gear, v]) => ({
      gear,
      km: v.km,
      speed: v.ms > 0 ? v.km / (v.ms / 3_600_000) : 0,
    }))
    .sort((a, b) => b.km - a.km);
  const gearMax = Math.max(1, ...gears.map((g) => g.km));

  // Velocidad: pico y distribución de km por banda.
  const peak = doneTrips.reduce((a, t) => Math.max(a, t.maxSpeedKmh), 0);
  const bandAcc: Record<string, number> = {};
  for (const t of doneTrips) {
    const b = parseBands(t.speedBands);
    for (const k of Object.keys(b)) bandAcc[k] = (bandAcc[k] ?? 0) + b[k];
  }
  const bands = Object.keys(bandAcc)
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => ({ key: k, km: bandAcc[k] }));
  const bandMax = Math.max(1, ...bands.map((b) => b.km));

  if (isLoading) {
    return (
      <View style={s.screen}>
        <Skeleton height={56} />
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
      contentContainerStyle={{ gap: space.md, paddingBottom: 100 }}>
      <View style={st.periodHeader}>
        <View style={st.chips}>
          {PERIODS.map((p) => (
            <Chip
              key={p.key}
              label={p.label}
              active={period === p.key}
              onPress={() => setPeriod(p.key)}
            />
          ))}
        </View>
      </View>

      {/* Récords Neumórficos */}
      <View style={st.recordGrid}>
        <View style={st.recordItem}>
          <StatTile
            label="KM TOTALES"
            icon={{ ios: "road.lanes", android: "straight" }}
            value={totalKm.toFixed(1)}
          />
        </View>
        <View style={st.recordItem}>
          <StatTile
            label="TOP SPEED"
            icon={{ ios: "gauge.with.needle.fill", android: "speed" }}
            value={peak.toFixed(0)}
          />
        </View>
      </View>

      <View style={st.recordGrid}>
        <View style={st.recordItem}>
          <StatTile
            label="TIEMPO TOTAL"
            icon={{ ios: "clock.fill", android: "schedule" }}
            value={doneTrips.length ? fmtDur(totalMs).split(" ")[0] : "—"}
          />
        </View>
        <View style={st.recordItem}>
          <StatTile
            label="MAX RANGO"
            icon={{ ios: "bolt.fill", android: "bolt" }}
            value={longest.toFixed(1)}
          />
        </View>
      </View>

      {/* Gráficos con Estilo Consola */}
      <Surface>
        <Text style={st.chartTitle}>HISTORIAL DE CARGAS (KM)</Text>
        {closed.length ? (
          <View style={st.chartContainer}>
            <View style={st.barChart}>
              {closed.map((c) => (
                <View key={c.id} style={st.barWrap}>
                  <LinearGradient
                    colors={[colors.accent, "transparent"]}
                    style={[st.bar, { height: (c.kmTotal / max) * 100 + "%" }]}
                  />
                </View>
              ))}
            </View>
            <Muted>
              Promedio: {avg.toFixed(1)} km · Máximo: {max.toFixed(1)} km
            </Muted>
          </View>
        ) : (
          <Muted>Aún no hay cargas cerradas en este período.</Muted>
        )}
      </Surface>

      <Surface>
        <Text style={st.chartTitle}>EFICIENCIA POR MARCHA</Text>
        {gears.length ? (
          <View style={{ gap: space.md }}>
            {gears.map((g) => (
              <View key={g.gear} style={{ gap: 6 }}>
                <View style={s.rowBetween}>
                  <Text style={st.gearLabel}>{g.gear.toUpperCase()}</Text>
                  <Text style={st.gearValue}>
                    {g.km.toFixed(1)} KM · {g.speed.toFixed(0)} KM/H
                  </Text>
                </View>
                <View style={st.progressTrack}>
                  <LinearGradient
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    colors={[colors.accent2, colors.accent]}
                    style={[st.progressBar, { width: `${(g.km / gearMax) * 100}%` }]}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Muted>Sin datos de marcha suficientes.</Muted>
        )}
      </Surface>

      <Surface>
        <Text style={st.chartTitle}>BANDAS DE VELOCIDAD (KM)</Text>
        {bands.length ? (
          <View style={st.bandGrid}>
            {bands.map((b) => (
              <View key={b.key} style={st.bandItem}>
                <View style={st.bandNeumorph}>
                  <Text style={st.bandValue}>{b.km.toFixed(1)}</Text>
                  <Text style={st.bandKey}>{bandLabel(b.key)}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Muted>Sin datos de GPS registrados.</Muted>
        )}
      </Surface>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  periodHeader: {
    paddingVertical: space.sm,
  },
  chips: { flexDirection: "row", gap: 8 },
  recordGrid: { flexDirection: "row", gap: space.md },
  recordItem: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, boxShadow: neu.outSm },
  chartTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: space.md,
  },
  chartContainer: { gap: space.sm },
  barChart: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 120,
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.2)",
    padding: 8,
    borderRadius: 8,
  },
  barWrap: { flex: 1, height: "100%", justifyContent: "flex-end" },
  bar: { width: "100%", borderRadius: 2 },
  gearLabel: { color: colors.text, fontSize: 12, fontWeight: "700" },
  gearValue: { color: colors.accent, fontSize: 11, fontWeight: "800" },
  progressTrack: {
    height: 6,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBar: { height: "100%", borderRadius: 3 },
  bandGrid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  bandItem: { width: "30%" },
  bandNeumorph: {
    backgroundColor: colors.surface,
    padding: 10,
    borderRadius: 12,
    boxShadow: neu.outSm,
    alignItems: "center",
    gap: 2,
  },
  bandValue: { color: colors.accent2, fontSize: 16, fontWeight: "800" },
  bandKey: { color: colors.muted, fontSize: 9, fontWeight: "700" },
});
