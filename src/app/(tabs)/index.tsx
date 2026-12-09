import React, { useEffect, useState } from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Btn, Card, Chip, Muted, StatTile, s } from "@/ui/components";
import {
  TripConditionsModal,
  type TripConditions,
} from "@/ui/TripConditionsModal";
import { RangeGauge } from "@/ui/RangeGauge";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { space } from "@/ui/theme";
import {
  useRange,
  useActiveTrip,
  useRefresh,
  useSettings,
  useBattery,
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
import { timeAgo } from "@/ui/format";

export default function Home() {
  const r = useRange();
  const { data: trip } = useActiveTrip();
  const { data: set } = useSettings();
  const bat = useBattery();
  const refresh = useRefresh();
  const snackbar = useSnackbar();
  const dlg = useDialog();
  const [registerOpen, setRegisterOpen] = useState(false);
  const manual = set?.measureMode === "manual";
  // Odómetro real del vehículo y km sumados por la app desde que se registró.
  const odoBase = set && set.odometerKm > 0 ? set.odometerKm : null;
  const odoSince = useKmSince(set?.odometerAt ?? null);

  // Reloj para evaluar la vigencia del aviso de movimiento sin romper la
  // pureza del render (mismo patrón que la pantalla de viaje).
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Aviso de movimiento detectado por la vigilancia (sin viaje en curso).
  const motionDetected =
    !trip &&
    set?.motionPromptAt != null &&
    now - set.motionPromptAt < 30 * 60_000;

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
      style={s.screen}
      contentContainerStyle={{ gap: space.sm, paddingBottom: 40 }}>
      {/* Héroe: la autonomía restante, el dato más importante. */}
      <Card blur>
        <Muted>Autonomía restante</Muted>
        <View style={h.hero}>
          <RangeGauge left={r ? r.left : null} usable={r ? r.usable : null} />
          {set ? (
            <Muted>
              Útil: {r ? r.usable.toFixed(1) : "--"} km de{" "}
              {r ? r.total.toFixed(0) : set.rangeKm} km · reserva{" "}
              {Math.round(set.reserve * 100)} %
            </Muted>
          ) : null}
        </View>
        <Muted>Marcha</Muted>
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
        <Muted>Peso</Muted>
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
        <Muted>Es una estimación. Mantén un margen de seguridad.</Muted>
      </Card>

      {/* Franja de métricas: los dos números de apoyo. */}
      <View style={h.metrics}>
        <View style={h.metricItem}>
          <StatTile
            size="sm"
            label="Recorridos"
            icon={{ ios: "road.lanes", android: "route" }}
            value={r ? `${r.km.toFixed(1)} km` : "--"}
          />
        </View>
        <View style={h.metricItem}>
          {bat.enabled && bat.last ? (
            <StatTile
              size="sm"
              label="Batería (BMS)"
              icon={{ ios: "battery.100", android: "battery_full" }}
              value={`${bat.last.soc}%`}
            />
          ) : (
            <StatTile
              size="sm"
              label="Autonomía útil"
              icon={{ ios: "bolt.fill", android: "bolt" }}
              value={r ? `${r.usable.toFixed(1)} km` : "--"}
            />
          )}
        </View>
      </View>

      {bat.enabled && bat.last ? (
        <Card>
          <View style={h.bmsRow}>
            <Muted>Voltaje: {(bat.last.voltageMv / 1000).toFixed(1)} V</Muted>
            <Muted>
              Temperatura:{" "}
              {bat.last.tempMaxC != null
                ? bat.last.tempMaxC.toFixed(0) + " °C"
                : "—"}
            </Muted>
          </View>
          <Muted>Leída {timeAgo(bat.last.at)}</Muted>
        </Card>
      ) : null}

      {/* Contraste con el odómetro real de la moto (si se registró). */}
      {odoBase != null && set?.odometerAt ? (
        <Card>
          <Muted>Odómetro del vehículo</Muted>
          <View style={h.metrics}>
            <View style={h.metricItem}>
              <StatTile
                size="sm"
                label="Registrado"
                icon={{ ios: "gauge.with.needle", android: "speed" }}
                value={`${odoBase.toFixed(0)} km`}
              />
            </View>
            <View style={h.metricItem}>
              <StatTile
                size="sm"
                label="App desde entonces"
                icon={{
                  ios: "chart.line.uptrend.xyaxis",
                  android: "trending_up",
                }}
                value={`${(odoSince.data ?? 0).toFixed(1)} km`}
              />
            </View>
          </View>
          <Muted>
            Debería marcar ≈ {(odoBase + (odoSince.data ?? 0)).toFixed(0)} km.
            Compáralo con el contador de la moto para verificar los cálculos.
          </Muted>
        </Card>
      ) : null}

      {/* Aviso de la vigilancia: no inicia el viaje, solo invita a hacerlo. */}
      {motionDetected ? (
        <Card>
          <Muted>
            Se detectó movimiento hace un momento. Pulsa «
            {manual ? "Registrar viaje" : "Iniciar viaje"}» para empezar a
            registrar el recorrido.
          </Muted>
        </Card>
      ) : null}

      {/* Jerarquía de acciones: 1 primaria + 3 secundarias apiladas. Un viaje
          abierto manda siempre: si quedara uno huérfano en modo manual, el
          botón "Ver viaje en curso" permite cerrarlo en vez de dejar los km
          inalcanzables. */}
      {trip ? (
        <Btn label="Ver viaje en curso" onPress={() => router.push("/trip")} />
      ) : manual ? (
        <Btn label="Registrar viaje" onPress={() => setRegisterOpen(true)} />
      ) : (
        <Btn label="Iniciar viaje" onPress={onStart} />
      )}
      <Btn label="Carga completa" kind="soft" size="sm" onPress={onCharge} />
      <Btn
        label="Calibrar"
        kind="soft"
        size="sm"
        onPress={() => router.push("/calibrate")}
      />
      <Btn
        label="Mantenimiento"
        kind="soft"
        size="sm"
        onPress={() => router.push("/maintenance")}
      />

      {/* Registro de viaje en modo manual. */}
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

const h = StyleSheet.create({
  hero: { alignItems: "center", paddingVertical: space.sm },
  metrics: { flexDirection: "row", gap: space.sm },
  metricItem: { flex: 1 },
  bmsRow: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
  },
});
