import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Btn, Card, EmptyState, Muted, s } from "@/ui/components";
import { colors } from "@/ui/theme";
import { useSnackbar } from "@/ui/Snackbar";
import {
  addMaintenance,
  listMaintenance,
  markDone,
  totalKm,
  deleteMaintenance,
  restoreMaintenance,
} from "@/data/repositories/maintenanceRepo";

export default function Maintenance() {
  const insets = useSafeAreaInsets();
  const q = useQueryClient();
  const { show } = useSnackbar();
  const { data: items = [] } = useQuery({
    queryKey: ["maint"],
    queryFn: listMaintenance,
  });
  const { data: odo = 0 } = useQuery({ queryKey: ["odo"], queryFn: totalKm });
  const [name, setName] = useState("");
  const [km, setKm] = useState("500");
  const reload = () => q.invalidateQueries();
  const inp = {
    color: colors.text,
    fontSize: 16,
    borderBottomWidth: 1,
    borderColor: colors.glassBorder,
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[s.screen, { paddingBottom: insets.bottom + 16 }]}>
        <Muted>Odómetro total registrado: {odo.toFixed(1)} km</Muted>
        <FlatList
          data={items}
          keyExtractor={(i) => String(i.id)}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
          ListEmptyComponent={
            <EmptyState text="No hay tareas de mantenimiento. Agrega una abajo." />
          }
          renderItem={({ item }) => {
            const due = item.lastDoneKm + item.intervalKm - odo;
            return (
              <Card>
                <Text style={s.text}>{item.name}</Text>
                <Muted>
                  {due <= 0
                    ? "Vencido hace " + Math.abs(due).toFixed(0) + " km"
                    : "Faltan " + due.toFixed(0) + " km"}
                </Muted>
                <Btn
                  label="Marcar como hecho"
                  kind="ghost"
                  onPress={async () => {
                    await markDone(item.id);
                    reload();
                  }}
                />
                <Btn
                  label="Eliminar"
                  kind="ghost"
                  onPress={() =>
                    Alert.alert("Eliminar tarea", item.name, [
                      { text: "Cancelar", style: "cancel" },
                      {
                        text: "Eliminar",
                        style: "destructive",
                        onPress: async () => {
                          const snapshot = { ...item };
                          await deleteMaintenance(item.id);
                          reload();
                          show({
                            message: "Tarea eliminada",
                            actionLabel: "Deshacer",
                            onAction: async () => {
                              await restoreMaintenance(snapshot);
                              reload();
                            },
                          });
                        },
                      },
                    ])
                  }
                />
              </Card>
            );
          }}
        />
        <Card>
          <TextInput
            placeholder="Tarea (ej. presión de llantas)"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
            style={inp}
          />
          <TextInput
            placeholder="Cada cuántos km"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            value={km}
            onChangeText={setKm}
            style={inp}
          />
          <Btn
            label="Agregar"
            onPress={async () => {
              if (!name.trim())
                return Alert.alert(
                  "Nombre requerido",
                  "Escribe el nombre de la tarea.",
                );
              await addMaintenance(name.trim(), Number(km) || 500);
              setName("");
              reload();
            }}
          />
        </Card>
      </View>
    </KeyboardAvoidingView>
  );
}
