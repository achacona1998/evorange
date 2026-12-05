import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Bar, Muted, s } from "@/ui/components";
import { levelColor } from "@/ui/theme";
import {
  useActiveTrip,
  useRange,
  useRefresh,
  useSettings,
} from "@/state/queries";
import { endTrip } from "@/data/repositories/chargeRepo";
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
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const stop = async () => {
    await stopTracking();
    await endTrip();
    // Con la detección automática activa, se vuelve a vigilar tras cerrar el viaje.
    if (set?.autoTrip) await startWatch();
    await scheduleIdleReminder(set?.idleDays ?? 14);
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
  return (
    <View style={[s.screen, { paddingBottom: insets.bottom + 16 }]}>
      <Card blur>
        <Muted>Distancia del viaje</Muted>
        <Text style={s.big}>{trip.distanceKm.toFixed(2)} km</Text>
        <Muted>
          Tiempo: {fmt(now - trip.startedAt)} | Media: {avg.toFixed(1)} km/h
        </Muted>
        <Muted>Máxima: {trip.maxSpeedKmh.toFixed(0)} km/h</Muted>
      </Card>
      {r && (
        <Card>
          <Muted>Restan aprox. {r.left.toFixed(1)} km</Muted>
          <Bar pct={r.pct} color={levelColor(r.pct)} />
        </Card>
      )}
      <Btn label="Terminar viaje" kind="danger" onPress={stop} />
    </View>
  );
}
