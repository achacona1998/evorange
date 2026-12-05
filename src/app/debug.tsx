import React from "react";
import { View, Text } from "react-native";
import { Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { eq } from "drizzle-orm";
import { db } from "@/data/db/client";
import { settings, trips, charges } from "@/data/db/schema";
import { Card, Muted, s } from "@/ui/components";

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
    </View>
  );
}
