import React, { useState, useEffect } from "react";
import { View, ScrollView, StyleSheet, Text, Animated } from "react-native";
import { router } from "expo-router";
import { Btn, Chip, s as globalStyles } from "@/ui/components";
import {
  TripConditionsModal,
  type TripConditions,
} from "@/ui/TripConditionsModal";
import { RangeGauge } from "@/ui/RangeGauge";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { colors, neu, radius, space } from "@/ui/theme";
import {
  useRange,
  useActiveTrip,
  useRefresh,
  useSettings,
  useKmSince,
} from "@/state/queries";
import {
  markFullCharge,
  startTrip,
  endTrip,
  logManualTrip,
} from "@/data/repositories/chargeRepo";
import {
  saveSetting,
  weightPresetLabel,
} from "@/data/repositories/settingsRepo";
import {
  startTracking,
  startWatch,
  stopTracking,
} from "@/platform/tracking/service";
import { scheduleIdleReminder } from "@/platform/notifications";

const h = StyleSheet.create({
  heroSection: {
    alignItems: "center",
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  odoWrap: {
    alignItems: "center",
    marginTop: space.sm,
  },
  odoLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 6,
  },
  odoValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  odoDigitBox: {
    backgroundColor: "#111",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    minWidth: 18,
    alignItems: "center",
  },
  odoText: {
    color: colors.accent2, // Verde Neón para odómetro
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "monospace",
    textShadowColor: "rgba(57, 255, 20, 0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  odoUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    marginLeft: 4,
  },

  telemetryGrid: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    ...neu.outSm,
    overflow: "hidden",
  },
  gridRow: { flexDirection: "row" },
  gridItem: { flex: 1, padding: space.md, alignItems: "center" },
  borderLeft: { borderLeftWidth: 1, borderLeftColor: colors.surfaceBorder },
  borderTop: { borderTopWidth: 1, borderTopColor: colors.surfaceBorder },
  gridLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  gridValue: {
    color: colors.accent, // Cian Neón
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "monospace",
    textShadowColor: "rgba(0, 242, 255, 0.3)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  gridUnit: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "700",
    marginLeft: 2,
  },

  selectors: { gap: space.md },
  selectorBlock: { gap: space.sm },
  selectorLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginLeft: 4,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  actionArea: { marginTop: space.sm },
  secondaryActions: { gap: space.sm },
  rowGap: { flexDirection: "row", gap: space.sm },
});

export default function Home() {
  const [bootAnim] = useState(() => new Animated.Value(0));
  const r = useRange();
  const { data: trip } = useActiveTrip();
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const snackbar = useSnackbar();
  const dlg = useDialog();
  const [registerOpen, setRegisterOpen] = useState(false);
  const manual = set?.measureMode === "manual";
  // Odómetro real del vehículo y km sumados por la app desde que se registró.
  const odoBase = set && set.odometerKm > 0 ? set.odometerKm : null;
  const odoSince = useKmSince(set?.odometerAt ?? null);

  useEffect(() => {
    Animated.timing(bootAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [bootAnim]);

  const onStart = async () => {
    try {
      await saveSetting("motionPromptAt", null); // el usuario ya decidió iniciar
      await startTrip();
      await startTracking();
      refresh();
      router.push("/trip");
    } catch (e) {
      await endTrip(); // no dejar un viaje abierto si falló el permiso
      refresh();
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.startsWith("PERMISO")) router.push("/permissions");
      else dlg.alert("Error", msg);
    }
  };
  const onCharge = () =>
    dlg.confirm({
      title: "Carga completa",
      message: "¿Reiniciar el contador de km desde la carga?",
      confirmLabel: "Sí, reiniciar",
      onConfirm: async () => {
        // Cerrar el viaje y reiniciar la carga son lo esencial y van
        // primero: si fallan, se avisa.
        try {
          await endTrip();
          await markFullCharge();
        } catch (e) {
          dlg.alert(
            "No se pudo reiniciar",
            e instanceof Error ? e.message : String(e),
          );
          return;
        }
        // El seguimiento es best-effort.
        try {
          await stopTracking();
          // Con la detección automática activa, se sigue vigilando tras la carga.
          if (set?.autoTrip) await startWatch();
          await scheduleIdleReminder(set?.idleDays ?? 14);
        } catch {
          /* la carga ya quedó registrada */
        }
        refresh();
      },
    });

  // Registro manual: crea el viaje ya cerrado (no hay viaje en curso).
  const onRegister = async (v: TripConditions) => {
    try {
      await logManualTrip({
        km: v.km ?? 0,
        weightKg: v.weightKg,
        gear: v.gear,
      });
      setRegisterOpen(false);
      refresh();
      snackbar.show({ message: "Viaje registrado" });
    } catch (e) {
      dlg.alert(
        "No se pudo registrar el viaje",
        e instanceof Error ? e.message : String(e),
      );
    }
  };

  return (
    <ScrollView
      style={globalStyles.screen}
      contentContainerStyle={{ gap: space.md, paddingBottom: 60 }}>
      {/* Héroe: El Velocímetro/Rango Neumórfico */}
      <Animated.View
        style={[
          h.heroSection,
          {
            opacity: bootAnim,
            transform: [
              {
                scale: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
          },
        ]}>
        <RangeGauge left={r ? r.left : null} usable={r ? r.usable : null} />
        
        {/* Odómetro sutil debajo de la rueda */}
        {odoBase != null && (
          <View style={h.odoWrap}>
            <Text style={h.odoLabel}>ODÓMETRO TOTAL</Text>
            <View style={h.odoValue}>
              {(odoBase + (odoSince.data ?? 0))
                .toFixed(0)
                .padStart(6, "0")
                .split("")
                .map((digit, i) => (
                  <View key={i} style={h.odoDigitBox}>
                    <Text style={h.odoText}>{digit}</Text>
                  </View>
                ))}
              <Text style={h.odoUnit}>KM</Text>
            </View>
          </View>
        )}
      </Animated.View>

      {/* Grid de Telemetría integrado (sin cards) */}
      <Animated.View
        style={[
          h.telemetryGrid,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          },
        ]}>
        <View style={h.gridRow}>
          <View style={h.gridItem}>
            <Text style={h.gridLabel}>TIEMPO ACTIVO</Text>
            <Text style={h.gridValue}>{trip ? "00:00:00" : "00:00:00"}</Text>
          </View>
          <View style={[h.gridItem, h.borderLeft]}>
            <Text style={h.gridLabel}>DISTANCIA</Text>
            <Text style={h.gridValue}>
              {r ? r.km.toFixed(1) : "0.0"} <Text style={h.gridUnit}>KM</Text>
            </Text>
          </View>
        </View>
        <View style={[h.gridRow, h.borderTop]}>
          <View style={h.gridItem}>
            <Text style={h.gridLabel}>VEL. PROMEDIO</Text>
            <Text style={h.gridValue}>
              0.0 <Text style={h.gridUnit}>KM/H</Text>
            </Text>
          </View>
          <View style={[h.gridItem, h.borderLeft]}>
            <Text style={h.gridLabel}>VEL. MÁXIMA</Text>
            <Text style={h.gridValue}>
              0.0 <Text style={h.gridUnit}>KM/H</Text>
            </Text>
          </View>
        </View>
      </Animated.View>

      {/* Selectores de Marcha y Peso en bloques neumáticos */}
      <Animated.View
        style={[
          h.selectors,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
          },
        ]}>
        <View style={h.selectorBlock}>
          <Text style={h.selectorLabel}>MARCHA SELECCIONADA</Text>
          <View style={h.chips}>
            {(set?.gears ?? []).map((g, i) => (
              <Chip
                key={g.name}
                label={g.name}
                active={set?.selectedGear === i}
                onPress={async () => {
                  await saveSetting("selectedGear", i);
                  refresh();
                }}
              />
            ))}
          </View>
        </View>

        <View style={h.selectorBlock}>
          <Text style={h.selectorLabel}>PESO / CARGA</Text>
          <View style={h.chips}>
            {(set?.weightPresets ?? []).map((w, i) => (
              <Chip
                key={w.label}
                label={weightPresetLabel(w)}
                active={set?.selectedWeight === i}
                onPress={async () => {
                  await saveSetting("selectedWeight", i);
                  refresh();
                }}
              />
            ))}
          </View>
        </View>
      </Animated.View>

      {/* Acción Principal */}
      <Animated.View
        style={[
          h.actionArea,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}>
        {trip ? (
          <Btn label="VER VIAJE ACTIVO" onPress={() => router.push("/trip")} />
        ) : manual ? (
          <Btn label="REGISTRAR VIAJE" onPress={() => setRegisterOpen(true)} />
        ) : (
          <Btn label="COMIENZO" onPress={onStart} />
        )}
      </Animated.View>

      {/* Acciones Secundarias */}
      <Animated.View
        style={[
          h.secondaryActions,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [40, 0],
                }),
              },
            ],
          },
        ]}>
        <Btn label="CARGA COMPLETA" kind="soft" size="sm" onPress={onCharge} />
        <View style={h.rowGap}>
          <Btn
            label="CALIBRAR"
            kind="soft"
            size="sm"
            onPress={() => router.push("/calibrate")}
          />
          <Btn
            label="MANTENIMIENTO"
            kind="soft"
            size="sm"
            onPress={() => router.push("/maintenance")}
          />
        </View>
      </Animated.View>

      <TripConditionsModal
        visible={registerOpen}
        title="Registrar viaje"
        confirmLabel="Guardar viaje"
        showKm
        requireKm
        weightPresets={set?.weightPresets ?? []}
        gears={set?.gears ?? []}
        initialWeightIdx={set?.selectedWeight ?? 0}
        initialGearIdx={set?.selectedGear ?? 0}
        onCancel={() => setRegisterOpen(false)}
        onConfirm={onRegister}
      />
    </ScrollView>
  );
}
