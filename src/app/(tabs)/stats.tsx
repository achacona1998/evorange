import React, { useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { Card, Chip, EmptyState, Muted, StatTile, s } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { colors, space } from "@/ui/theme";
import { useCalibrations, useCharges, useTrips } from "@/state/queries";
import { parseBands } from "@/domain/speedBands";

/** Ventana temporal del análisis. */
type Period = "7d" | "30d" | "all";

const PERIODS: { key: Period; label: string }[] = [
  { key: "7d", label: "7 días" },
  { key: "30d", label: "30 días" },
  { key: "all", label: "Todo" },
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
  return n >= 50 ? "50+ km/h" : n + "–" + (n + 10) + " km/h";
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
      contentContainerStyle={{ gap: space.sm, paddingBottom: 40 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {PERIODS.map((p) => (
          <Chip
            key={p.key}
            label={p.label}
            active={period === p.key}
            onPress={() => setPeriod(p.key)}
          />
        ))}
      </View>

      <StatTile
        label={
          "Km recorridos (" +
          doneTrips.length +
          " viaje" +
          (doneTrips.length === 1 ? "" : "s") +
          ")"
        }
        icon={{ ios: "road.lanes", android: "straight" }}
        value={totalKm.toFixed(1) + " km"}
      />
      <StatTile
        label="Tiempo sobre la moto"
        icon={{ ios: "clock.fill", android: "schedule" }}
        value={doneTrips.length ? fmtDur(totalMs) : "—"}
      />
      <StatTile
        label="Viaje más largo"
        icon={{ ios: "flag.checkered", android: "sports_score" }}
        value={doneTrips.length ? longest.toFixed(1) + " km" : "—"}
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
            <Muted>
              Cada barra es una carga, de la más antigua (izq.) a la más
              reciente (der.). Promedio: {avg.toFixed(1)} km · Máximo:{" "}
              {max.toFixed(1)} km.
            </Muted>
          </>
        ) : (
          <Muted>Aún no hay cargas cerradas en este período.</Muted>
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
            }}>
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

      {gears.length ? (
        <Card>
          <Muted>Rendimiento por marcha</Muted>
          <View style={{ gap: space.sm }}>
            {gears.map((g) => (
              <View key={g.gear} style={{ gap: 4 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}>
                  <Text style={s.text}>{g.gear}</Text>
                  <Muted>
                    {g.km.toFixed(1)} km · {g.speed.toFixed(1)} km/h
                  </Muted>
                </View>
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.track,
                    overflow: "hidden",
                  }}>
                  <View
                    style={{
                      width: `${(g.km / gearMax) * 100}%`,
                      height: 8,
                      backgroundColor: colors.accent,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
          <Muted>
            Km y velocidad media según la marcha con la que registraste cada
            viaje (los viajes sin marcha se agrupan como «Sin dato»).
          </Muted>
        </Card>
      ) : null}

      <StatTile
        label="Velocidad máxima alcanzada"
        icon={{ ios: "gauge.with.dots.needle.67percent", android: "speed" }}
        value={peak > 0 ? peak.toFixed(0) + " km/h" : "—"}
      />

      {bands.length ? (
        <Card>
          <Muted>Distribución por bandas de velocidad</Muted>
          <View style={{ gap: space.sm }}>
            {bands.map((b) => (
              <View key={b.key} style={{ gap: 4 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}>
                  <Text style={s.text}>{bandLabel(b.key)}</Text>
                  <Muted>{b.km.toFixed(1)} km</Muted>
                </View>
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.track,
                    overflow: "hidden",
                  }}>
                  <View
                    style={{
                      width: `${(b.km / bandMax) * 100}%`,
                      height: 8,
                      backgroundColor: colors.accent2,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
          <Muted>
            Km acumulados en cada franja de velocidad mientras el GPS estaba
            activo.
          </Muted>
        </Card>
      ) : null}
    </ScrollView>
  );
}
