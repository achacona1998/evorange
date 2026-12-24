import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  StyleSheet,
} from "react-native";
import { Btn, Chip, Label, Muted, NeuInput, s } from "./components";
import { colors, radius, space } from "./theme";
import type { Gear, WeightPreset } from "@/data/repositories/settingsRepo";
import { weightPresetLabel } from "@/data/repositories/settingsRepo";
import { Surface } from "./Surface";

/** Condiciones de un viaje introducidas por el usuario. */
export type TripConditions = {
  km: number | null;
  weightKg: number | null;
  gear: string | null;
};

type FormProps = {
  title: string;
  confirmLabel: string;
  showKm?: boolean;
  requireKm?: boolean;
  weightPresets: WeightPreset[];
  gears: Gear[];
  initialWeightIdx?: number | null;
  initialGearIdx?: number | null;
  onCancel: () => void;
  onConfirm: (v: TripConditions) => void;
};

/**
 * Modal compartido para introducir las condiciones de un viaje: km (opcional),
 * peso y marcha. Se usa al cerrar un viaje GPS y al registrar un viaje manual.
 * El formulario se monta al abrir, sembrando sus valores desde `initial*`.
 */
export function TripConditionsModal({
  visible,
  onCancel,
  ...form
}: FormProps & { visible: boolean }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      {visible ? <TripConditionsForm {...form} onCancel={onCancel} /> : null}
    </Modal>
  );
}

function TripConditionsForm({
  title,
  confirmLabel,
  showKm,
  requireKm,
  weightPresets,
  gears,
  initialWeightIdx,
  initialGearIdx,
  onCancel,
  onConfirm,
}: FormProps) {
  const [km, setKm] = useState("");
  const [weightIdx, setWeightIdx] = useState<number | null>(
    initialWeightIdx ?? null,
  );
  const [weightKg, setWeightKg] = useState(
    initialWeightIdx != null
      ? String(weightPresets[initialWeightIdx]?.kg ?? "")
      : "",
  );
  const [gearIdx, setGearIdx] = useState<number | null>(initialGearIdx ?? null);
  const [error, setError] = useState<string | null>(null);

  const resolvedWeight = () => {
    const v = Number(weightKg.replace(",", "."));
    if (isFinite(v) && v > 0) return v;
    if (weightIdx != null) return weightPresets[weightIdx]?.kg ?? null;
    return null;
  };
  const resolvedGear = () =>
    gearIdx != null ? (gears[gearIdx]?.name ?? null) : null;

  const confirm = () => {
    let kmVal: number | null = null;
    if (showKm) {
      const v = Number(km.replace(",", "."));
      if (!isFinite(v) || v < 0 || (requireKm && v <= 0)) {
        setError("Escribe un número válido (mayor que 0).");
        return;
      }
      kmVal = v;
    }
    onConfirm({ km: kmVal, weightKg: resolvedWeight(), gear: resolvedGear() });
  };

  return (
    <KeyboardAvoidingView style={h.backdrop} behavior="padding">
      <ScrollView
        style={h.modalScroll}
        contentContainerStyle={h.modalScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Surface style={h.modalCard}>
          <Text style={s.colTitle}>{title}</Text>
          {showKm ? (
            <>
              <Label>Km recorridos (km)</Label>
              <NeuInput
                value={km}
                onChangeText={(t) => {
                  setKm(t);
                  if (error) setError(null);
                }}
                keyboardType="numeric"
                autoFocus
                placeholder="0"
              />
              {error ? <Text style={h.error}>{error}</Text> : null}
            </>
          ) : null}
          <Label>Peso (kg)</Label>
          <View style={h.chips}>
            {weightPresets.map((w, i) => (
              <Chip
                key={w.label}
                label={weightPresetLabel(w)}
                active={weightIdx === i}
                onPress={() => {
                  setWeightIdx(i);
                  setWeightKg(String(w.kg));
                }}
              />
            ))}
          </View>
          <NeuInput
            value={weightKg}
            onChangeText={setWeightKg}
            keyboardType="numeric"
            placeholder="kg"
          />
          <Label>Marcha</Label>
          <View style={h.chips}>
            {gears.map((g, i) => (
              <Chip
                key={g.name}
                label={g.name}
                active={gearIdx === i}
                onPress={() => setGearIdx(i)}
              />
            ))}
          </View>
          <View style={{ marginTop: space.sm, gap: space.sm }}>
            <Btn label={confirmLabel} kind="primary" onPress={confirm} />
            <Btn label="Cancelar" kind="ghost" onPress={onCancel} />
          </View>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const h = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: space.md,
  },
  modalScroll: { flex: 1, width: "100%" },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
  },
  error: { color: colors.crit, fontSize: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
