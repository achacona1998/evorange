import React from "react";
import { View, Alert, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Btn, Card, Muted, StatTile, s } from "@/ui/components";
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

  const onStart = async () => {
    try {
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
            await stopTracking();
            await endTrip();
            await markFullCharge();
            // Con la detección automática activa, se sigue vigilando tras la carga.
            if (set?.autoTrip) await startWatch();
            await scheduleIdleReminder(set?.idleDays ?? 14);
            refresh();
          },
        },
      ],
    );

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: space.sm, paddingBottom: 40 }}
    >
      {/* Héroe: la autonomía restante, el dato más importante. */}
      <Card blur>
        <Muted>Autonomía restante</Muted>
        <View style={h.hero}>
          <RangeGauge left={r ? r.left : null} usable={r ? r.usable : null} />
          {set ? (
            <Muted>
              Útil {r ? r.usable.toFixed(1) : "--"} km de {set.rangeKm} km ·
              reserva {Math.round(set.reserve * 100)} %
            </Muted>
          ) : null}
        </View>
        <Muted>Es una estimación. Mantén un margen de seguridad.</Muted>
      </Card>

      {/* Franja de métricas: los dos números de apoyo. */}
      <View style={h.metrics}>
        <View style={h.metricItem}>
          <StatTile
            label="Recorridos"
            value={r ? `${r.km.toFixed(1)} km` : "--"}
          />
        </View>
        <View style={h.metricItem}>
          {bat.enabled && bat.last ? (
            <StatTile label="Batería (BMS)" value={`${bat.last.soc}%`} />
          ) : (
            <StatTile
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

      {/* Jerarquía de acciones: 1 primaria + 3 secundarias. */}
      {trip ? (
        <Btn label="Ver viaje en curso" onPress={() => router.push("/trip")} />
      ) : (
        <Btn label="Iniciar viaje" onPress={onStart} />
      )}
      <View style={h.actions}>
        <View style={h.actionItem}>
          <Btn label="Carga completa" kind="soft" onPress={onCharge} />
        </View>
        <View style={h.actionItem}>
          <Btn
            label="Calibrar"
            kind="soft"
            onPress={() => router.push("/calibrate")}
          />
        </View>
        <View style={h.actionItem}>
          <Btn
            label="Mantenimiento"
            kind="soft"
            onPress={() => router.push("/maintenance")}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const h = StyleSheet.create({
  hero: { alignItems: "center", paddingVertical: space.sm },
  metrics: { flexDirection: "row", gap: space.sm },
  metricItem: { flex: 1 },
  bmsRow: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  actions: { flexDirection: "row", gap: space.xs },
  actionItem: { flex: 1 },
});
