import React from "react";
import { View, Text, Alert } from "react-native";
import { router } from "expo-router";
import { Btn, Card, Bar, Muted, s } from "@/ui/components";
import { levelColor } from "@/ui/theme";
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
    } catch (e: any) {
      await endTrip(); // no dejar un viaje abierto si falló el permiso
      refresh();
      if (String(e.message).startsWith("PERMISO")) router.push("/permissions");
      else Alert.alert("Error", String(e.message));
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
    <View style={s.screen}>
      <Card blur>
        <Muted>Km restantes estimados</Muted>
        <Text style={s.big}>{r ? r.left.toFixed(1) : "--"} km</Text>
        {r && <Bar pct={r.pct} color={levelColor(r.pct)} />}
        <Muted>
          {r ? "Recorridos desde la carga: " + r.km.toFixed(1) + " km" : ""}
        </Muted>
        <Muted>Es una estimación. Mantén un margen de seguridad.</Muted>
      </Card>
      {bat.enabled && bat.last ? (
        <Card>
          <Muted>Batería real (BMS)</Muted>
          <Text style={s.big}>{bat.last.soc}%</Text>
          <Bar
            pct={1 - bat.last.soc / 100}
            color={levelColor(1 - bat.last.soc / 100)}
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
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
      {trip ? (
        <Btn label="Ver viaje en curso" onPress={() => router.push("/trip")} />
      ) : (
        <Btn label="Iniciar viaje" onPress={onStart} />
      )}
      <Btn label="Carga completa" kind="ghost" onPress={onCharge} />
      <Btn
        label="Calibrar autonomía"
        kind="ghost"
        onPress={() => router.push("/calibrate")}
      />
      <Btn
        label="Mantenimiento"
        kind="ghost"
        onPress={() => router.push("/maintenance")}
      />
    </View>
  );
}
