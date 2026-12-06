import React, { useEffect, useState } from "react";
import { Text, Linking, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Btn, Card, Muted, s } from "@/ui/components";
import { permissionStatus } from "@/platform/permissions";

// Traduce el estado crudo de Expo a español.
const statusLabel = (v: string) =>
  v === "granted"
    ? "Concedido"
    : v === "denied"
      ? "Denegado"
      : v === "undetermined"
        ? "Sin decidir"
        : v;

export default function Permissions() {
  const insets = useSafeAreaInsets();
  const [st, setSt] = useState({ fg: "?", bg: "?", nt: "?" });
  const check = async () => setSt(await permissionStatus());
  useEffect(() => {
    let active = true;
    permissionStatus().then((s) => {
      if (active) setSt(s);
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}
    >
      <Card>
        <Text style={s.text}>Por qué pedimos esto</Text>
        <Muted>
          La ubicación se usa solo para sumar los kilómetros recorridos. Los
          datos se guardan en tu teléfono y no se envían a ningún servidor.
        </Muted>
        <Muted>
          Para contar km con la pantalla apagada, Android pide ubicación «todo
          el tiempo».
        </Muted>
      </Card>
      <Card>
        <Text style={s.text}>
          Ubicación (primer plano): {statusLabel(st.fg)}
        </Text>
        <Text style={s.text}>
          Ubicación (segundo plano): {statusLabel(st.bg)}
        </Text>
        <Text style={s.text}>Notificaciones: {statusLabel(st.nt)}</Text>
      </Card>
      <Btn
        label="1. Permitir ubicación"
        onPress={async () => {
          await Location.requestForegroundPermissionsAsync();
          check();
        }}
      />
      <Btn
        label="2. Permitir en segundo plano"
        onPress={async () => {
          await Location.requestBackgroundPermissionsAsync();
          check();
        }}
      />
      <Btn
        label="3. Permitir notificaciones"
        onPress={async () => {
          await Notifications.requestPermissionsAsync();
          check();
        }}
      />
      <Btn
        label="Abrir ajustes del sistema"
        kind="ghost"
        onPress={() => Linking.openSettings()}
      />
    </ScrollView>
  );
}
