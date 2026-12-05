import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { eq } from "drizzle-orm";
import { db } from "@/data/db/client";
import { settings, trips, charges } from "@/data/db/schema";
import { Card, Muted, s } from "@/ui/components";
import { colors } from "@/ui/theme";
import {
  readBasicInfo,
  requestBlePermissions,
  scanDevices,
  type BmsDevice,
  type BmsReading,
} from "@/platform/bms/client";

export default function Debug() {
  const insets = useSafeAreaInsets();
  const { data } = useQuery({
    queryKey: ["debug"],
    refetchInterval: 2000,
    queryFn: async () => {
      const hb = await db
        .select()
        .from(settings)
        .where(eq(settings.key, "debugHeartbeat"));
      const t = await db.select().from(trips);
      const c = await db.select().from(charges);
      return {
        hb: hb[0] ? JSON.parse(hb[0].value) : null,
        trips: t.length,
        charges: c.length,
        km: c.reduce((a, x) => a + x.kmTotal, 0),
      };
    },
  });

  const [devices, setDevices] = useState<BmsDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<BmsReading | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scan = async () => {
    setError(null);
    setResult(null);
    setDevices([]);
    const ok = await requestBlePermissions();
    if (!ok) {
      setError("Permisos de Bluetooth denegados");
      return;
    }
    setScanning(true);
    try {
      const found = await scanDevices((d) =>
        setDevices((prev) => (prev.some((x) => x.id === d.id) ? prev : [...prev, d])),
      );
      setDevices(found);
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setScanning(false);
    }
  };

  const read = async (id: string) => {
    setReading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await readBasicInfo(id));
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setReading(false);
    }
  };

  // Pantalla de diagnóstico: solo disponible en desarrollo. En producción
  // (build de tienda) se redirige al inicio para no exponer datos internos.
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <View style={[s.screen, { paddingBottom: insets.bottom + 16 }]}>
      <Card>
        <Text style={s.text}>Último latido de la tarea GPS:</Text>
        <Muted>
          {data?.hb
            ? new Date(data.hb.at).toLocaleTimeString("es") +
              " (" +
              data.hb.points +
              " puntos)"
            : "ninguno"}
        </Muted>
        <Text style={s.text}>
          Viajes: {data?.trips ?? 0} Cargas: {data?.charges ?? 0}
        </Text>
        <Text style={s.text}>Km acumulados: {(data?.km ?? 0).toFixed(2)}</Text>
      </Card>
      <Card>
        <Muted>
          Prueba: 1) inicia un viaje y camina 200 m. 2) Apaga la pantalla 2
          minutos. 3) Cierra la app deslizándola. 4) Camina otros 200 m y
          reábrela. Si el latido y los km avanzaron, la tarea escribe en segundo
          plano.
        </Muted>
      </Card>
      <Card>
        <Text style={s.text}>Batería por Bluetooth (BMS)</Text>
        <Muted>
          {scanning
            ? "Buscando…"
            : `Toca un dispositivo para leer el registro 0x03.`}
        </Muted>
        <Pressable onPress={scan} style={s.ghost}>
          <Text style={s.btnText}>Escanear BMS</Text>
        </Pressable>
        {devices.map((d) => (
          <Pressable key={d.id} onPress={() => read(d.id)} style={s.ghost}>
            <Text style={s.btnText}>{d.name ?? d.id}</Text>
          </Pressable>
        ))}
        {reading ? <Muted>Leyendo…</Muted> : null}
        {error ? <Text style={{ color: colors.crit }}>{error}</Text> : null}
        {result ? (
          <View style={{ gap: 4 }}>
            <Text style={s.text}>SOC: {result.soc}%</Text>
            <Text style={s.text}>
              Voltaje: {(result.voltageMv / 1000).toFixed(2)} V
            </Text>
            <Text style={s.text}>
              Corriente: {(result.currentMa / 1000).toFixed(2)} A
            </Text>
            <Text style={s.text}>
              Capacidad: {result.remainingCapacityAh.toFixed(2)} /{" "}
              {result.nominalCapacityAh.toFixed(2)} Ah
            </Text>
            <Text style={s.text}>
              Temperatura:{" "}
              {result.tempMaxC != null ? result.tempMaxC.toFixed(1) + " °C" : "—"}
            </Text>
            <Text style={s.text}>Ciclos: {result.cycles}</Text>
            <Muted>{result.raw}</Muted>
          </View>
        ) : null}
      </Card>
    </View>
  );
}
