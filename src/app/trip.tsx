import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Chip, Muted, StatTile, s } from "@/ui/components";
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
  const [closeOpen, setCloseOpen] = useState(false);
  const [weightIdx, setWeightIdx] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState("");
  const [gearIdx, setGearIdx] = useState<number | null>(null);
  const [manualKm, setManualKm] = useState("");
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const resolvedWeight = () => {
    const v = Number(weightKg.replace(",", "."));
    return isFinite(v) && v > 0 ? v : null;
  };
  const resolvedGear = () =>
    gearIdx != null ? (set?.gears[gearIdx]?.name ?? null) : null;

  // Cierre del viaje: guarda condiciones y detiene los servicios (best-effort).
  const finishTrip = async () => {
    if (set?.measureMode === "manual") {
      const v = Number(manualKm.replace(",", "."));
      if (!isFinite(v) || v < 0)
        return Alert.alert(
          "Km inválidos",
          "Escribe un número válido (0 o más).",
        );
      if (trip) await editTripDistance(trip.id, v);
    }
    try {
      await endTrip({ weightKg: resolvedWeight(), gear: resolvedGear() });
    } catch (e) {
      Alert.alert(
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
  // Abre el modal de cierre pidiendo peso y marcha.
  const stop = () => {
    setManualKm("");
    setWeightIdx(set?.selectedWeight ?? 0);
    setWeightKg(
      set ? String(set.weightPresets[set.selectedWeight]?.kg ?? "") : "",
    );
    setGearIdx(set?.selectedGear ?? 0);
    setCloseOpen(true);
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

      {/* Cierre del viaje: se piden los km (si es manual), el peso y la marcha. */}
      <Modal
        visible={closeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCloseOpen(false)}>
        <KeyboardAvoidingView style={h.backdrop} behavior="padding">
          <ScrollView
            style={h.modalScroll}
            contentContainerStyle={h.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={h.modalCard}>
              <Text style={s.text}>Cerrar viaje</Text>
              {manual ? (
                <>
                  <Muted>Km recorridos (km)</Muted>
                  <TextInput
                    value={manualKm}
                    onChangeText={setManualKm}
                    keyboardType="numeric"
                    autoFocus
                    placeholder="0"
                    placeholderTextColor={colors.muted}
                    style={h.modalInput}
                  />
                </>
              ) : null}
              <Muted>Peso (kg)</Muted>
              <View style={h.chips}>
                {(set?.weightPresets ?? []).map((w, i) => (
                  <Chip
                    key={w.label}
                    label={w.label}
                    active={weightIdx === i}
                    onPress={() => {
                      setWeightIdx(i);
                      setWeightKg(String(w.kg));
                    }}
                  />
                ))}
              </View>
              <TextInput
                value={weightKg}
                onChangeText={setWeightKg}
                keyboardType="numeric"
                placeholder="kg"
                placeholderTextColor={colors.muted}
                style={h.modalInput}
              />
              <Muted>Marcha</Muted>
              <View style={h.chips}>
                {(set?.gears ?? []).map((g, i) => (
                  <Chip
                    key={g.name}
                    label={g.name}
                    active={gearIdx === i}
                    onPress={() => setGearIdx(i)}
                  />
                ))}
              </View>
              <Btn
                label="Guardar y terminar"
                kind="danger"
                onPress={finishTrip}
              />
              <Btn
                label="Cancelar"
                kind="ghost"
                onPress={() => setCloseOpen(false)}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    padding: space.md,
  },
  modalScroll: { flex: 1, width: "100%" },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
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
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
