import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  TextInput,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Muted, StatTile, s } from "@/ui/components";
import { RangeGauge } from "@/ui/RangeGauge";
import { colors, radius, space } from "@/ui/theme";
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
  const [now, setNow] = useState(() => Date.now());
  const [manualOpen, setManualOpen] = useState(false);
  const [manualKm, setManualKm] = useState("");
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const doStop = async () => {
    // Cerrar el viaje es lo esencial y va primero: si falla, se avisa.
    try {
      await endTrip();
    } catch (e) {
      Alert.alert(
        "No se pudo terminar el viaje",
        e instanceof Error ? e.message : String(e),
      );
      return;
    }
    // El resto es best-effort: un fallo de ubicación o notificaciones no debe
    // dejar el viaje abierto.
    try {
      await stopTracking();
      // Con la detección automática activa, se vuelve a vigilar tras cerrar el viaje.
      if (set?.autoTrip) await startWatch();
      await scheduleIdleReminder(set?.idleDays ?? 14);
    } catch {
      /* el viaje ya quedó cerrado */
    }
    refresh();
    router.replace("/");
  };
  // Cierre en modo manual: se piden los km antes de cerrar el viaje.
  const confirmManual = async () => {
    const v = Number(manualKm.replace(",", "."));
    if (!isFinite(v) || v < 0)
      return Alert.alert("Km inválidos", "Escribe un número válido (0 o más).");
    if (trip) await editTripDistance(trip.id, v);
    setManualOpen(false);
    await doStop();
  };
  // Terminar el viaje es irreversible: se pide confirmación (o los km en manual).
  const stop = () => {
    if (set?.measureMode === "manual") {
      setManualKm("");
      setManualOpen(true);
      return;
    }
    Alert.alert(
      "Terminar viaje",
      "¿Cerrar el viaje en curso? No se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Terminar", style: "destructive", onPress: doStop },
      ],
    );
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

        {/* Métricas del viaje en curso. */}
        <View style={h.metrics}>
          <View style={h.metricItem}>
            <StatTile
              label="Distancia"
              value={trip.distanceKm.toFixed(2) + " km"}
            />
          </View>
          <View style={h.metricItem}>
            <StatTile label="Tiempo" value={fmt(now - trip.startedAt)} />
          </View>
        </View>
        <Card>
          <View style={h.row}>
            <Muted>Media: {avg.toFixed(1)} km/h</Muted>
            <Muted>Máxima: {trip.maxSpeedKmh.toFixed(0)} km/h</Muted>
          </View>
        </Card>

        {manual ? (
          <Muted>Modo manual: al terminar escribe los km recorridos.</Muted>
        ) : null}
        <Btn label="Terminar viaje" kind="danger" onPress={stop} />
      </ScrollView>

      {/* Cierre en modo manual: se piden los km antes de cerrar el viaje. */}
      <Modal
        visible={manualOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setManualOpen(false)}>
        <View style={h.backdrop}>
          <View style={h.modalCard}>
            <Text style={s.text}>Km recorridos</Text>
            <Muted>Escribe la distancia total del viaje, en kilómetros.</Muted>
            <TextInput
              value={manualKm}
              onChangeText={setManualKm}
              keyboardType="numeric"
              autoFocus
              placeholder="0"
              placeholderTextColor={colors.muted}
              style={h.modalInput}
            />
            <Btn
              label="Guardar y terminar"
              kind="danger"
              onPress={confirmManual}
            />
            <Btn
              label="Cancelar"
              kind="ghost"
              onPress={() => setManualOpen(false)}
            />
          </View>
        </View>
      </Modal>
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
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: space.md,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.sm,
  },
  modalInput: {
    color: colors.text,
    fontSize: 18,
    borderBottomWidth: 1,
    borderColor: colors.glassBorder,
    paddingVertical: space.xs,
  },
});
