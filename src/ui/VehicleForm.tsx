import React, { useState } from "react";
import { Text, View } from "react-native";
import { Btn, Card, IconButton, Label, Muted, NeuInput, s } from "./components";
import { colors, space } from "./theme";
import type { Gear } from "@/data/repositories/settingsRepo";

/** Valores editables de la ficha del vehículo. */
export type VehicleFormValue = {
  riderKg: number;
  paxKg: number;
  batteryVoltage: number;
  batteryAh: number;
  motorW: number;
  topSpeedKmh: number;
  gears: Gear[];
};

type Strings = Record<string, string>;

const toStr = (v: VehicleFormValue): Strings => ({
  riderKg: String(v.riderKg),
  paxKg: String(v.paxKg),
  batteryVoltage: String(v.batteryVoltage),
  batteryAh: String(v.batteryAh),
  motorW: String(v.motorW),
  topSpeedKmh: String(v.topSpeedKmh),
});

const num = (s: string) => {
  const v = Number(s.replace(",", "."));
  return isFinite(v) && v >= 0 ? v : 0;
};

/** Formulario reutilizable de la ficha del vehículo (onboarding/Ajustes/prueba). */
export function VehicleForm({
  value,
  onChange,
}: {
  value: VehicleFormValue;
  onChange: (v: VehicleFormValue) => void;
}) {
  const [f, setF] = useState<Strings>(() => toStr(value));
  const [gears, setGears] = useState<Gear[]>(value.gears);

  const emit = (nextF: Strings, nextGears: Gear[]) =>
    onChange({
      riderKg: num(nextF.riderKg),
      paxKg: num(nextF.paxKg),
      batteryVoltage: num(nextF.batteryVoltage),
      batteryAh: num(nextF.batteryAh),
      motorW: num(nextF.motorW),
      topSpeedKmh: num(nextF.topSpeedKmh),
      gears: nextGears,
    });

  const set = (key: keyof Strings) => (text: string) => {
    const nf = { ...f, [key]: text };
    setF(nf);
    emit(nf, gears);
  };
  const setGear = (i: number, patch: Partial<Gear>) => {
    const ng = gears.map((g, j) => (j === i ? { ...g, ...patch } : g));
    setGears(ng);
    emit(f, ng);
  };
  const addGear = () => {
    const last = gears[gears.length - 1];
    const ng: Gear[] = [
      ...gears,
      { name: `${gears.length + 1}ª`, speedKmh: (last?.speedKmh ?? 0) + 10 },
    ];
    setGears(ng);
    emit(f, ng);
  };
  const removeGear = (i: number) => {
    if (gears.length <= 1) return;
    const ng = gears.filter((_, j) => j !== i);
    setGears(ng);
    emit(f, ng);
  };

  return (
    <>
      <Card>
        <Label>Peso del conductor (kg)</Label>
        <NeuInput
          value={f.riderKg}
          onChangeText={set("riderKg")}
          keyboardType="numeric"
        />
        <Label>Peso por pasajero (kg)</Label>
        <NeuInput
          value={f.paxKg}
          onChangeText={set("paxKg")}
          keyboardType="numeric"
        />
      </Card>
      <Card>
        <Label>Batería: voltaje (V)</Label>
        <NeuInput
          value={f.batteryVoltage}
          onChangeText={set("batteryVoltage")}
          keyboardType="numeric"
        />
        <Label>Batería: capacidad (Ah)</Label>
        <NeuInput
          value={f.batteryAh}
          onChangeText={set("batteryAh")}
          keyboardType="numeric"
        />
      </Card>
      <Card>
        <Label>Motor: potencia (W)</Label>
        <NeuInput
          value={f.motorW}
          onChangeText={set("motorW")}
          keyboardType="numeric"
        />
        <Label>Velocidad máxima (km/h)</Label>
        <NeuInput
          value={f.topSpeedKmh}
          onChangeText={set("topSpeedKmh")}
          keyboardType="numeric"
        />
      </Card>
      <Card>
        <Label>Marchas</Label>
        <Muted>Nombre y velocidad típica de cada marcha.</Muted>
        {gears.map((g, i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              marginTop: space.xs,
            }}>
            <NeuInput
              value={g.name}
              onChangeText={(t) => setGear(i, { name: t })}
              style={{ flex: 1.5 }}
              placeholder="Marcha"
            />
            <NeuInput
              value={String(g.speedKmh)}
              onChangeText={(t) => setGear(i, { speedKmh: num(t) })}
              keyboardType="numeric"
              style={{ flex: 1 }}
              placeholder="km/h"
            />
            {gears.length > 1 ? (
              <IconButton
                ios="trash"
                android="delete"
                label={`Quitar ${g.name || "marcha"}`}
                onPress={() => removeGear(i)}
                color={colors.crit}
                size={18}
              />
            ) : null}
          </View>
        ))}
        <View style={{ marginTop: space.sm }}>
          <Btn label="Agregar marcha" kind="soft" size="sm" onPress={addGear} />
        </View>
      </Card>
    </>
  );
}
