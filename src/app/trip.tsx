import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Muted, StatTile, s } from "@/ui/components";
import {
  TripConditionsModal,
  type TripConditions,
} from "@/ui/TripConditionsModal";
import { RangeGauge } from "@/ui/RangeGauge";
import { useDialog } from "@/ui/Dialog";
import { colors, space, type, effects } from "@/ui/theme";
import {
  useActiveTrip,
  useRange,
  useRefresh,
  useSettings,
} from "@/state/queries";
import { editTripDistance, endTrip } from "@/data/repositories/chargeRepo";
import { startWatch, stopTracking } from "@/platform/tracking/service";
import { scheduleIdleReminder } from "@/platform/notifications";

const fmt = (ms: number) => {
  const m = Math.floor(ms / 60000);
  return Math.floor(m / 60) + " h " + (m % 60) + " min";
};

export default function Trip() {
  const insets = useSafeAreaInsets();
  const { data: trip } = useActiveTrip();
  const { data: set } = useSettings();
  const r = useRange();
  const refresh = useRefresh();
  const dlg = useDialog();
  const [now, setNow] = useState(() => Date.now());
  const [closeOpen, setCloseOpen] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Cierre del viaje: guarda condiciones y detiene los servicios (best-effort).
  const finishTrip = async (v: TripConditions) => {
    if (v.km != null && trip) await editTripDistance(trip.id, v.km);
    try {
      await endTrip({ weightKg: v.weightKg, gear: v.gear });
    } catch (e) {
      dlg.alert(
        "No se pudo terminar el viaje",
        e instanceof Error ? e.message : String(e),
      );
      return;
    }
    try {
      await stopTracking();
      if (set?.autoTrip) await startWatch();
      await scheduleIdleReminder(set?.idleDays ?? 14);
    } catch {
      /* el viaje ya quedó cerrado */
    }
    setCloseOpen(false);
    refresh();
    router.replace("/");
  };
  if (!trip)
    return (
      <View style={[s.screen, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={s.text}>No hay viaje activo.</Text>
      </View>
    );

  const avg =
    trip.distanceKm / Math.max((now - trip.startedAt) / 3_600_000, 0.001);
  const manual = set?.measureMode === "manual";
  return (
    <>
      <ScrollView
        style={s.screen}
        contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}>
        {/* Héroe en vivo: autonomía restante. */}
        <Card blur>
          <Muted>Autonomía durante el viaje</Muted>
          <View style={h.hero}>
            <RangeGauge left={r ? r.left : null} usable={r ? r.usable : null} />
          </View>
        </Card>

        {/* Métricas en vivo: solo tienen sentido con GPS. */}
        {!manual ? (
          <>
            <View style={h.metrics}>
              <View style={h.metricItem}>
                <StatTile
                  label="Distancia"
                  icon={{ ios: "location.fill", android: "location_on" }}
                  value={trip.distanceKm.toFixed(2)}
                  unit="km"
                />
              </View>
              <View style={h.metricItem}>
                <StatTile
                  label="Tiempo"
                  icon={{ ios: "clock.fill", android: "schedule" }}
                  value={fmt(now - trip.startedAt)}
                />
              </View>
            </View>
            <Card>
              <View style={h.row}>
                <View style={h.rowItem}>
                  <Muted>MEDIA</Muted>
                  <Text style={h.digitalValue}>{avg.toFixed(1)} <Text style={h.unit}>KM/H</Text></Text>
                </View>
                <View style={h.rowItem}>
                  <Muted>MÁXIMA</Muted>
                  <Text style={h.digitalValue}>{trip.maxSpeedKmh.toFixed(0)} <Text style={h.unit}>KM/H</Text></Text>
                </View>
              </View>
            </Card>
          </>
        ) : (
          <Muted>Modo manual: al terminar escribe los km recorridos.</Muted>
        )}
        <Btn
          label="Terminar viaje"
          kind="danger"
          onPress={() => setCloseOpen(true)}
        />
      </ScrollView>

      {/* Cierre del viaje: se piden los km (si es manual), el peso y la marcha. */}
      <TripConditionsModal
        visible={closeOpen}
        title="Cerrar viaje"
        confirmLabel="Guardar y terminar"
        showKm={manual}
        requireKm={manual}
        weightPresets={set?.weightPresets ?? []}
        gears={set?.gears ?? []}
        initialWeightIdx={set?.selectedWeight ?? 0}
        initialGearIdx={set?.selectedGear ?? 0}
        onCancel={() => setCloseOpen(false)}
        onConfirm={finishTrip}
      />
    </>
  );
}

const h = StyleSheet.create({
  hero: { alignItems: "center", paddingVertical: space.sm },
  metrics: { flexDirection: "row", gap: space.sm },
  metricItem: { flex: 1 },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: space.md,
  },
  rowItem: { gap: 4 },
  digitalValue: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: "700",
    fontFamily: type.lcd,
    ...effects.digitalGlow,
  },
  unit: { fontSize: 10, color: "#888888" },
});
