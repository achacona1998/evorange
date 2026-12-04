import React, { useEffect, useState } from "react";
import { ScrollView, Text, TextInput, Alert } from "react-native";
import { router } from "expo-router";
import { Btn, Card, Muted, s } from "@/ui/components";
import { colors } from "@/ui/theme";
import { useSettings, useRefresh } from "@/state/queries";
import { saveSetting } from "@/data/repositories/settingsRepo";
import {
  exportCsv,
  exportChargesCsv,
  exportBackup,
  importBackup,
} from "@/data/export/backup";
import { scheduleIdleReminder } from "@/platform/notifications";

export default function Settings() {
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const [range, setRange] = useState("");
  const [reserve, setReserve] = useState("");
  const [idle, setIdle] = useState("");
  useEffect(() => {
    if (set) {
      setRange(String(set.rangeKm));
      setReserve(String(Math.round(set.reserve * 100)));
      setIdle(String(set.idleDays));
    }
  }, [set]);

  const save = async () => {
    const days = Math.max(0, Math.floor(Number(idle) || 0));
    await saveSetting("rangeKm", Number(range) || 60);
    await saveSetting("reserve", Math.min(0.5, (Number(reserve) || 15) / 100));
    await saveSetting("idleDays", days);
    await scheduleIdleReminder(days);
    refresh();
    Alert.alert("Guardado");
  };
  const restore = () =>
    Alert.alert(
      "Importar respaldo",
      "Esto reemplaza TODOS los datos actuales. ¿Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reemplazar",
          style: "destructive",
          onPress: async () => {
            try {
              Alert.alert(
                (await importBackup()) ? "Respaldo importado" : "No se importó",
              );
              refresh();
            } catch {
              Alert.alert("Archivo inválido");
            }
          },
        },
      ],
    );
  const input = {
    color: colors.text,
    fontSize: 18,
    borderBottomWidth: 1,
    borderColor: colors.glassBorder,
  };
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{
        gap: 12,
        paddingBottom: 40,
      }}>
      <Card>
        <Text style={s.text}>Autonomía inicial (km)</Text>
        <TextInput
          value={range}
          onChangeText={setRange}
          keyboardType="numeric"
          style={input}
        />
        <Text style={s.text}>Reserva de seguridad (%)</Text>
        <TextInput
          value={reserve}
          onChangeText={setReserve}
          keyboardType="numeric"
          style={input}
        />
        <Text style={s.text}>Aviso de inactividad (días, 0 = desactivado)</Text>
        <TextInput
          value={idle}
          onChangeText={setIdle}
          keyboardType="numeric"
          style={input}
        />
        <Btn label="Guardar" onPress={save} />
        <Muted>
          Empieza con un valor conservador y deja que la calibración lo ajuste.
        </Muted>
      </Card>
      <Btn label="Exportar viajes a CSV" kind="ghost" onPress={exportCsv} />
      <Btn
        label="Exportar cargas a CSV"
        kind="ghost"
        onPress={exportChargesCsv}
      />
      <Btn label="Crear respaldo (JSON)" kind="ghost" onPress={exportBackup} />
      <Btn label="Importar respaldo" kind="ghost" onPress={restore} />
      <Btn
        label="Permisos de ubicación"
        kind="ghost"
        onPress={() => router.push("/permissions")}
      />
      <Btn
        label="Evitar que el sistema cierre la app"
        kind="ghost"
        onPress={() => router.push("/battery-guide")}
      />
      <Btn
        label="Diagnóstico"
        kind="ghost"
        onPress={() => router.push("/debug")}
      />
    </ScrollView>
  );
}
