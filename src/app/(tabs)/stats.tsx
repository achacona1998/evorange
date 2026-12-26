import React, { useState } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { SymbolView } from "expo-symbols";
import { Chip, Muted } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { colors, space, radius, effects, type } from "@/ui/theme";
import { useCharges, useTrips } from "@/state/queries";
import { parseBands } from "@/domain/speedBands";
import { LinearGradient } from "expo-linear-gradient";
import { TabHeader, TabNavbar } from "@/ui/TabNavigation";

type Period = "7d" | "30d" | "all";

const PERIODS: { key: Period; label: string }[] = [
  { key: "7d", label: "7 DÍAS" },
  { key: "30d", label: "30 DÍAS" },
  { key: "all", label: "TODO" },
];

const cutoffOf = (p: Period): number | null => {
  if (p === "all") return null;
  const days = p === "7d" ? 7 : 30;
  return Date.now() - days * 24 * 60 * 60 * 1000;
};

const fmtDur = (ms: number): string => {
  const m = Math.floor(ms / 60_000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

const bandLabel = (k: string): string => {
  const n = Number(k);
  return n >= 50 ? "50+" : `${n}–${n + 10}`;
};

const fmtDate = (timestamp: number): string =>
  new Date(timestamp)
    .toLocaleDateString("es", {
      day: "2-digit",
      month: "short",
    })
    .replace(".", "")
    .toUpperCase();

export default function Stats() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: trips = [] } = useTrips();
  const [period, setPeriod] = useState<Period>("all");

  const cutoff = cutoffOf(period);
  const inPeriod = (ts: number) => cutoff == null || ts >= cutoff;

  const doneTrips = trips.filter(
    (t) => t.endedAt != null && inPeriod(t.startedAt),
  );

  const closed = charges
    .filter((c) => c.closedAt && inPeriod(c.startedAt))
    .slice(0, 10)
    .reverse();

  const maxCharge = Math.max(1, ...closed.map((c) => c.kmTotal));

  const avgCharge = closed.length
    ? closed.reduce((a, c) => a + c.kmTotal, 0) / closed.length
    : 0;

  const totalKm = doneTrips.reduce((a, t) => a + t.distanceKm, 0);

  const longestTrip = doneTrips.reduce(
    (longest, trip) =>
      trip.distanceKm > (longest?.distanceKm ?? 0) ? trip : longest,
    doneTrips[0],
  );

  // Distancia y velocidad media por marcha.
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
      percentage: totalKm > 0 ? (v.km / totalKm) * 100 : 0,
    }))
    .sort((a, b) => b.km - a.km);

  const gearMax = Math.max(1, ...gears.map((g) => g.km));

  // Distribución por bandas de velocidad.
  const bandAcc: Record<string, number> = {};

  for (const t of doneTrips) {
    const b = parseBands(t.speedBands);

    for (const k of Object.keys(b)) {
      bandAcc[k] = (bandAcc[k] ?? 0) + b[k];
    }
  }

  const bands = Object.keys(bandAcc)
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => ({
      key: k,
      km: bandAcc[k],
    }));

  const totalBandKm = bands.reduce((a, b) => a + b.km, 0);
  const bandMax = Math.max(1, ...bands.map((b) => b.km));

  if (isLoading) {
    return (
      <View style={st.screen}>
        <View style={st.headerSection}>
          <TabHeader title="STATS" />
        </View>

        <TabNavbar />

        <ScrollView
          style={st.content}
          contentContainerStyle={st.contentContainer}>
          <Skeleton height={56} />
          <Skeleton height={120} />
          <Skeleton height={180} />
          <Skeleton height={180} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={st.screen}>
      <View style={st.headerSection}>
        <TabHeader title="STATS" />
      </View>

      <TabNavbar />

      <ScrollView
        style={st.content}
        contentContainerStyle={st.contentContainer}
        showsVerticalScrollIndicator={false}>
        {/* Selector temporal */}
        <View style={st.periodSection}>
          <Text style={st.eyebrow}>PERÍODO DE ANÁLISIS</Text>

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

        {/* Resumen general */}
        <View style={st.metricsSection}>
          <View style={st.metricsHeader}>
            <Text style={st.sectionTitle}>RESUMEN DE ACTIVIDAD</Text>

            <SymbolView
              name="chart.bar.xaxis"
              size={16}
              tintColor={colors.accent}
            />
          </View>

          <View style={st.metricsGrid}>
            <View style={st.metric}>
              <Text style={st.metricLabel}>DISTANCIA TOTAL</Text>

              <View style={st.metricValueRow}>
                <Text style={st.metricValue}>{totalKm.toFixed(1)}</Text>
                <Text style={st.metricUnit}>km</Text>
              </View>
            </View>

            <View style={[st.metric, st.metricRight]}>
              <Text style={st.metricLabel}>AUTONOMÍA PROMEDIO</Text>

              <View style={st.metricValueRow}>
                <Text style={st.metricValue}>{avgCharge.toFixed(1)}</Text>
                <Text style={st.metricUnit}>km</Text>
              </View>
            </View>

            <View style={[st.metric, st.metricBottom]}>
              <Text style={st.metricLabel}>RECORRIDOS</Text>

              <View style={st.metricValueRow}>
                <Text style={st.metricValue}>{doneTrips.length}</Text>
                <Text style={st.metricUnit}>
                  {doneTrips.length === 1 ? "viaje" : "viajes"}
                </Text>
              </View>
            </View>

            <View style={[st.metric, st.metricRight, st.metricBottom]}>
              <Text style={st.metricLabel}>VIAJE MÁS LARGO</Text>

              <View style={st.metricValueRow}>
                <Text style={st.metricValue}>
                  {longestTrip ? longestTrip.distanceKm.toFixed(1) : "0.0"}
                </Text>
                <Text style={st.metricUnit}>km</Text>
              </View>

              {longestTrip && (
                <Text style={st.metricSecondary}>
                  {fmtDur(longestTrip.endedAt! - longestTrip.startedAt)}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Historial de cargas */}
        <View style={st.chartSection}>
          <View style={st.sectionHeading}>
            <View>
              <Text style={st.sectionTitle}>HISTORIAL DE CARGAS</Text>
              <Text style={st.sectionSubtitle}>DISTANCIA POR CARGA</Text>
            </View>

            <Text style={st.chartUnit}>km</Text>
          </View>

          {closed.length ? (
            <>
              <View style={st.barChart}>
                {[0.25, 0.5, 0.75, 1].map((v) => (
                  <View
                    key={v}
                    style={[st.chartGuide, { bottom: 28 + v * 100 }]}
                  />
                ))}

                {/* Referencia del promedio */}
                <View
                  style={[
                    st.averageGuide,
                    { bottom: 28 + (avgCharge / maxCharge) * 100 },
                  ]}>
                  <View style={st.averageGuideLine} />
                  <Text style={st.averageGuideLabel}>PROM.</Text>
                </View>

                {closed.map((c) => {
                  const height = Math.max(3, (c.kmTotal / maxCharge) * 100);

                  return (
                    <View key={c.id} style={st.barColumn}>
                      <Text style={st.barValue}>{c.kmTotal.toFixed(0)}</Text>

                      <View style={st.barTrack}>
                        <LinearGradient
                          colors={[colors.accent, colors.accent2]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 0, y: 1 }}
                          style={[st.bar, { height: `${height}%` }]}
                        />
                      </View>

                      <Text style={st.barDate} numberOfLines={1}>
                        {fmtDate(c.startedAt)}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={st.chartSummary}>
                <View>
                  <Text style={st.summaryLabel}>PROMEDIO</Text>
                  <View style={st.summaryValueRow}>
                    <Text style={st.summaryValue}>{avgCharge.toFixed(1)}</Text>
                    <Text style={st.summaryUnit}>km</Text>
                  </View>
                </View>

                <View style={st.summaryDivider} />

                <View>
                  <Text style={st.summaryLabel}>MÁXIMO</Text>
                  <View style={st.summaryValueRow}>
                    <Text style={st.summaryValue}>{maxCharge.toFixed(1)}</Text>
                    <Text style={st.summaryUnit}>km</Text>
                  </View>
                </View>

                <View style={st.summarySpacer} />

                <Text style={st.summaryCount}>{closed.length} CARGAS</Text>
              </View>
            </>
          ) : (
            <Muted>Aún no hay cargas cerradas en este período.</Muted>
          )}
        </View>

        {/* Distribución por marcha */}
        <View style={st.chartSection}>
          <View style={st.sectionHeading}>
            <View>
              <Text style={st.sectionTitle}>USO POR MARCHA</Text>
              <Text style={st.sectionSubtitle}>DISTRIBUCIÓN DE DISTANCIA</Text>
            </View>

            <Text style={st.chartUnit}>km</Text>
          </View>

          {gears.length ? (
            <View style={st.listChart}>
              {gears.map((g) => (
                <View key={g.gear} style={st.gearItem}>
                  <View style={st.gearHeading}>
                    <View style={st.gearIdentity}>
                      <Text style={st.gearLabel} numberOfLines={1}>
                        {g.gear.toUpperCase()}
                      </Text>

                      <Text style={st.gearPercentage}>
                        {g.percentage.toFixed(1)}% DEL RECORRIDO
                      </Text>
                    </View>

                    <View style={st.gearStats}>
                      <View style={st.gearDistanceRow}>
                        <Text style={st.gearDistance}>{g.km.toFixed(1)}</Text>
                        <Text style={st.gearUnit}>km</Text>
                      </View>

                      <Text style={st.gearSpeed}>
                        MEDIA {g.speed.toFixed(0)} km/h
                      </Text>
                    </View>
                  </View>

                  <View style={st.progressTrack}>
                    <LinearGradient
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      colors={[colors.accent2, colors.accent]}
                      style={[
                        st.progressBar,
                        { width: `${(g.km / gearMax) * 100}%` },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Muted>Sin datos de marcha suficientes.</Muted>
          )}
        </View>

        {/* Distribución de velocidad */}
        <View style={st.chartSection}>
          <View style={st.sectionHeading}>
            <View>
              <Text style={st.sectionTitle}>BANDAS DE VELOCIDAD</Text>
              <Text style={st.sectionSubtitle}>
                DISTANCIA RECORRIDA POR RANGO
              </Text>
            </View>

            <Text style={st.chartUnit}>km/h</Text>
          </View>

          {bands.length ? (
            <>
              <View style={st.bandDistribution}>
                {bands.map((b) => {
                  const percentage =
                    totalBandKm > 0 ? (b.km / totalBandKm) * 100 : 0;

                  return (
                    <View
                      key={b.key}
                      style={[
                        st.bandSegment,
                        {
                          flex: Math.max(b.km, 0.02),
                          backgroundColor: colors.accent,
                          opacity: 0.35 + percentage / 150,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              <View style={st.listChart}>
                {bands.map((b) => {
                  const percentage =
                    totalBandKm > 0 ? (b.km / totalBandKm) * 100 : 0;

                  return (
                    <View key={b.key} style={st.bandItem}>
                      <View style={st.bandHeading}>
                        <Text style={st.bandLabel}>
                          {bandLabel(b.key)} km/h
                        </Text>

                        <View style={st.bandValues}>
                          <Text style={st.bandValue}>{b.km.toFixed(1)}</Text>
                          <Text style={st.bandUnit}>km</Text>
                          <Text style={st.bandPercentage}>
                            {percentage.toFixed(1)}%
                          </Text>
                        </View>
                      </View>

                      <View style={st.progressTrack}>
                        <LinearGradient
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          colors={[colors.accent2, colors.accent]}
                          style={[
                            st.progressBar,
                            { width: `${(b.km / bandMax) * 100}%` },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            <Muted>Sin datos de GPS registrados.</Muted>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: space.md + space.sm,
  },

  headerSection: {
    marginBottom: space.xl + space.md + 5,
  },

  content: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: space.md,
    paddingBottom: 100,
    gap: space.xl,
  },

  periodSection: {
    gap: space.sm,
  },

  eyebrow: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
  },

  chips: {
    flexDirection: "row",
    gap: 8,
  },

  metricsSection: {
    gap: space.md,
  },

  metricsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4,
  },

  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  metric: {
    width: "50%",
    minHeight: 88,
    justifyContent: "center",
    paddingVertical: space.sm,
    paddingRight: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },

  metricRight: {
    paddingLeft: space.md,
    paddingRight: 0,
    borderLeftWidth: 1,
    borderLeftColor: colors.surfaceBorder,
  },

  metricBottom: {
    borderBottomWidth: 0,
  },

  metricLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },

  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    marginTop: 5,
  },

  metricValue: {
    color: colors.accent,
    fontFamily: type.lcd,
    fontSize: 25,
    fontWeight: "800",
    ...effects.digitalGlow,
  },

  metricUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
  },

  metricSecondary: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
    marginTop: 4,
  },

  chartSection: {
    gap: space.md,
    paddingTop: space.lg,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },

  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  sectionSubtitle: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 5,
  },

  chartUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },

  // Gráfica de cargas
  barChart: {
    height: 170,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 5,
    paddingTop: 20,
    paddingBottom: 20,
    position: "relative",
  },

  chartGuide: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderColor: colors.surfaceBorder,
    borderStyle: "dashed",
    opacity: 0.55,
  },

  averageGuide: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 2,
  },

  averageGuideLine: {
    flex: 1,
    borderTopWidth: 1,
    borderColor: colors.accent,
    borderStyle: "dashed",
    opacity: 0.85,
  },

  averageGuideLabel: {
    color: colors.accent,
    fontSize: 7,
    fontWeight: "900",
    marginLeft: 4,
  },

  barColumn: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
    zIndex: 1,
  },

  barValue: {
    color: colors.text,
    fontSize: 8,
    fontWeight: "800",
  },

  barTrack: {
    width: "65%",
    height: 100,
    justifyContent: "flex-end",
    backgroundColor: colors.background,
    borderRadius: 3,
    overflow: "hidden",
  },

  bar: {
    width: "100%",
    minHeight: 3,
    borderRadius: 3,
  },

  barDate: {
    color: colors.muted,
    fontSize: 7,
    fontWeight: "700",
  },

  chartSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },

  summaryLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },

  summaryValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    marginTop: 4,
  },

  summaryValue: {
    color: colors.text,
    fontFamily: type.lcd,
    fontSize: 13,
    fontWeight: "800",
  },

  summaryUnit: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
  },

  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.surfaceBorder,
  },

  summarySpacer: {
    flex: 1,
  },

  summaryCount: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
  },

  // Gráficas horizontales
  listChart: {
    gap: space.lg,
  },

  progressTrack: {
    height: 7,
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },

  progressBar: {
    height: "100%",
    borderRadius: radius.pill,
  },

  // Marchas
  gearItem: {
    gap: space.sm,
  },

  gearHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },

  gearIdentity: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  gearLabel: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },

  gearPercentage: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  gearStats: {
    alignItems: "flex-end",
    flexShrink: 0,
    gap: 3,
  },

  gearDistanceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },

  gearDistance: {
    color: colors.accent,
    fontFamily: type.lcd,
    fontSize: 13,
    fontWeight: "800",
    ...effects.digitalGlow,
  },

  gearUnit: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
  },

  gearSpeed: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
  },

  // Bandas de velocidad
  bandDistribution: {
    height: 8,
    flexDirection: "row",
    gap: 2,
    overflow: "hidden",
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },

  bandSegment: {
    height: "100%",
    borderRadius: radius.pill,
  },

  bandItem: {
    gap: space.sm,
  },

  bandHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },

  bandLabel: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },

  bandValues: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },

  bandValue: {
    color: colors.accent,
    fontFamily: type.lcd,
    fontSize: 11,
    fontWeight: "800",
    ...effects.digitalGlow,
  },

  bandUnit: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
  },

  bandPercentage: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
    marginLeft: 5,
  },
});
