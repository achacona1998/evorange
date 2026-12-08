import React, { useEffect, useState } from "react";
import { View, Alert, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Btn, Card, Chip, Muted, StatTile, s } from "@/ui/components";
import { RangeGauge } from "@/ui/RangeGauge";
import { space } from "@/ui/theme";
import {
  useRange,
  useActiveTrip,
  useRefresh,
  useSettings,
  useBattery,
} from "@/state/queries";
import {
  markFullCharge,
  startTrip,
  endTrip,
} from "@/data/repositories/chargeRepo";
import { saveSetting } from "@/data/repositories/settingsRepo";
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
      else Alert.alert("Error", msg);
    }
  };
  const onCharge = () =>
    Alert.alert(
      "Carga completa",
      "¿Reiniciar el contador de km desde la carga?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, reiniciar",
          onPress: async () => {
            // Cerrar el viaje y reiniciar la carga son lo esencial y van
            // primero: si fallan, se avisa.
            try {
              await endTrip();
              await markFullCharge();
            } catch (e) {
              Alert.alert(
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
        },
      ],
    );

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
              label={w.label}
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
            value={r ? `${r.km.toFixed(1)} km` : "--"}
          />
        </View>
        <View style={h.metricItem}>
          {bat.enabled && bat.last ? (
            <StatTile
              size="sm"
              label="Batería (BMS)"
              value={`${bat.last.soc}%`}
            />
          ) : (
            <StatTile
              size="sm"
              label="Autonomía útil"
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

      {/* Aviso de la vigilancia: no inicia el viaje, solo invita a hacerlo. */}
      {motionDetected ? (
        <Card>
          <Muted>
            Se detectó movimiento hace un momento. Pulsa «Iniciar viaje» para
            empezar a registrar el recorrido.
          </Muted>
        </Card>
      ) : null}

      {/* Jerarquía de acciones: 1 primaria + 3 secundarias apiladas. */}
      {trip ? (
        <Btn label="Ver viaje en curso" onPress={() => router.push("/trip")} />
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
