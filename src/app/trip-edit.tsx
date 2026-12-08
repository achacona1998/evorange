import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Chip, Muted, s } from "@/ui/components";
import { colors } from "@/ui/theme";
import {
  editTripDistance,
  deleteTrip,
  getTrip,
  getChargeById,
  restoreTrip,
  setTripConditions,
} from "@/data/repositories/chargeRepo";
import { useRefresh, useSettings } from "@/state/queries";
import { useSnackbar } from "@/ui/Snackbar";

export default function TripEdit() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tid = Number(id);
  const refresh = useRefresh();
  const { show } = useSnackbar();
  const [km, setKm] = useState("");
  const { data: set } = useSettings();
  const [weightKg, setWeightKg] = useState("");
  const [gear, setGear] = useState<string | null>(null);
  useEffect(() => {
    getTrip(tid).then((t) => {
      if (!t) return;
      setKm(t.distanceKm.toFixed(2));
      setWeightKg(t.weightKg != null ? String(t.weightKg) : "");
      setGear(t.gear ?? null);
    });
  }, [tid]);

  const save = async () => {
    const v = Number(km.replace(",", "."));
    if (!isFinite(v) || v < 0) return Alert.alert("Valor inválido");
    await editTripDistance(tid, v);
    const w = Number(weightKg.replace(",", "."));
    await setTripConditions(tid, {
      weightKg: isFinite(w) && w > 0 ? w : null,
      gear,
    });
    refresh();
    router.back();
  };
  const del = async () => {
    const t = await getTrip(tid);
    if (!t) return;
    const c = await getChargeById(t.chargeId);
    const prevKm = c?.kmTotal ?? 0;
    const snapshot = { ...t };
    Alert.alert("Borrar viaje", "Se restarán sus km de la carga. ¿Continuar?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: async () => {
          await deleteTrip(tid);
          refresh();
          router.back();
          show({
            message: "Viaje borrado",
            actionLabel: "Deshacer",
            onAction: async () => {
              await restoreTrip(snapshot, prevKm);
              refresh();
            },
          });
        },
      },
    ]);
  };
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={s.screen}
        contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}>
        <Card>
          <Text style={s.text}>Distancia del viaje (km)</Text>
          <TextInput
            value={km}
            onChangeText={setKm}
            keyboardType="decimal-pad"
            style={{
              color: colors.text,
              fontSize: 22,
              borderBottomWidth: 1,
              borderColor: colors.glassBorder,
            }}
          />
          <Muted>
            Al guardar, el total de km de la carga se ajusta con la diferencia.
          </Muted>
        </Card>
        <Card>
          <Text style={s.text}>Peso (kg)</Text>
          <TextInput
            value={weightKg}
            onChangeText={setWeightKg}
            keyboardType="numeric"
            style={{
              color: colors.text,
              fontSize: 18,
              borderBottomWidth: 1,
              borderColor: colors.glassBorder,
            }}
          />
          <Text style={s.text}>Marcha</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(set?.gears ?? []).map((g) => (
              <Chip
                key={g.name}
                label={g.name}
                active={gear === g.name}
                onPress={() => setGear(g.name)}
              />
            ))}
          </View>
        </Card>
        <Btn label="Guardar" onPress={save} />
        <Btn label="Borrar viaje" kind="danger" onPress={del} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
