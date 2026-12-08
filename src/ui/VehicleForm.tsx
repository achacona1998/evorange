import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Btn, Card, IconButton, Muted, s } from "./components";
import { colors, space } from "./theme";
import type { Gear } from "@/data/repositories/settingsRepo";

/** Valores editables de la ficha del vehículo. */
export type VehicleFormValue = {
  vehicleTareKg: number;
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
  vehicleTareKg: String(v.vehicleTareKg),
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

const input = {
  color: colors.text,
  fontSize: 18,
  borderBottomWidth: 1,
  borderColor: colors.glassBorder,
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
      vehicleTareKg: num(nextF.vehicleTareKg),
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
        <Text style={s.text}>Peso del vehículo (tara, kg)</Text>
        <TextInput
          value={f.vehicleTareKg}
          onChangeText={set("vehicleTareKg")}
          keyboardType="numeric"
          style={input}
        />
        <Text style={s.text}>Peso del conductor (kg)</Text>
        <TextInput
          value={f.riderKg}
          onChangeText={set("riderKg")}
          keyboardType="numeric"
          style={input}
        />
        <Text style={s.text}>Peso por pasajero (kg)</Text>
        <TextInput
          value={f.paxKg}
          onChangeText={set("paxKg")}
          keyboardType="numeric"
          style={input}
        />
      </Card>
      <Card>
        <Text style={s.text}>Batería: voltaje (V)</Text>
        <TextInput
          value={f.batteryVoltage}
          onChangeText={set("batteryVoltage")}
          keyboardType="numeric"
          style={input}
        />
        <Text style={s.text}>Batería: capacidad (Ah)</Text>
        <TextInput
          value={f.batteryAh}
          onChangeText={set("batteryAh")}
          keyboardType="numeric"
          style={input}
        />
      </Card>
      <Card>
        <Text style={s.text}>Motor: potencia (W)</Text>
        <TextInput
          value={f.motorW}
          onChangeText={set("motorW")}
          keyboardType="numeric"
          style={input}
        />
        <Text style={s.text}>Velocidad máxima (km/h)</Text>
        <TextInput
          value={f.topSpeedKmh}
          onChangeText={set("topSpeedKmh")}
          keyboardType="numeric"
          style={input}
        />
      </Card>
      <Card>
        <Text style={s.text}>Marchas</Text>
        <Muted>Nombre y velocidad típica de cada marcha.</Muted>
        {gears.map((g, i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
            }}>
            <TextInput
              value={g.name}
              onChangeText={(t) => setGear(i, { name: t })}
              style={[input, { flex: 1 }]}
              placeholder="Marcha"
              placeholderTextColor={colors.muted}
            />
            <TextInput
              value={String(g.speedKmh)}
              onChangeText={(t) => setGear(i, { speedKmh: num(t) })}
              keyboardType="numeric"
              style={[input, { flex: 1 }]}
              placeholder="km/h"
              placeholderTextColor={colors.muted}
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
        <Btn label="Agregar marcha" kind="ghost" size="sm" onPress={addGear} />
      </Card>
    </>
  );
}
