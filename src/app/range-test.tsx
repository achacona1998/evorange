import React, { useState } from "react";
import { View, Text, Alert, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Chip, EmptyState, Muted, s } from "@/ui/components";
import { useSnackbar } from "@/ui/Snackbar";
import {
  useBattery,
  useCharge,
  useSettings,
  useRefresh,
} from "@/state/queries";
import { saveSetting } from "@/data/repositories/settingsRepo";
import { updateRange } from "@/domain/range";
import { usedFromSoc } from "@/domain/thresholds";
import { logCalibration } from "@/data/repositories/chargeRepo";
import { resolveParams, type Conditions } from "@/domain/consumption";

export default function RangeTest() {
  const insets = useSafeAreaInsets();
  const { data: c } = useCharge();
  const { data: set } = useSettings();
  const bat = useBattery();
  const refresh = useRefresh();
  const { show } = useSnackbar();
  const [bars, setBars] = useState<number | null>(null);
  const [useSoc, setUseSoc] = useState(false);
  const [gearIdx, setGearIdx] = useState(0);
  const [weightIdx, setWeightIdx] = useState(0);
  const [seeded, setSeeded] = useState(false);
  if (set && !seeded) {
    setSeeded(true);
    setGearIdx(set.selectedGear);
    setWeightIdx(set.selectedWeight);
  }

  const hasSoc = bat.useForRange && bat.last != null;
  const totalBars = set?.batteryBars ?? 4;

  // Nivel final elegido → fracción de batería usada en este ciclo.
  const fractionUsed =
    useSoc && bat.last
      ? usedFromSoc(bat.last.soc)
      : bars != null
        ? 1 - bars / totalBars
        : null;
  const preview =
    c && set && fractionUsed != null
      ? updateRange(set.rangeKm, c.kmTotal, fractionUsed)
      : null;

  const gear = set?.gears[gearIdx] ?? set?.gears[0];
  const weight = set?.weightPresets[weightIdx] ?? set?.weightPresets[0];
  const cond: Conditions | null =
    gear && weight ? { speedKmh: gear.speedKmh, weightKg: weight.kg } : null;

  const apply = async () => {
    if (!set) return;
    if (!c)
      return Alert.alert(
        "Sin ciclo activo",
        "Marca una «Carga completa» al 100 % y registra tus km antes de calcular.",
      );
    if (fractionUsed == null)
      return Alert.alert(
        "Elige el nivel final",
        "Selecciona las barras restantes (o el SOC real) antes de calcular.",
      );
    const run = async () => {
      const next = updateRange(set.rangeKm, c.kmTotal, fractionUsed);
      await saveSetting("rangeKm", Math.round(next * 10) / 10);
      if (cond) {
        const params = resolveParams(set.topSpeedKmh, cond);
        await saveSetting("rangeModel", {
          ...params,
          corrections: set.rangeModel.corrections,
        });
      }
      // Solo se registra la muestra fiable (>= 20 % de batería usada).
      if (fractionUsed >= 0.2)
        await logCalibration({
          at: Date.now(),
          chargeId: c.id,
          kmCycle: c.kmTotal,
          fractionUsed,
          rangeResult: next,
          weightKg: cond ? cond.weightKg : null,
          gear: gear ? gear.name : null,
        });
      refresh();
      show({ message: "Autonomía estimada: " + next.toFixed(1) + " km" });
      router.back();
    };
    await run();
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}>
      <Card>
        <Text style={s.text}>¿Para qué sirve esta prueba?</Text>
        <Muted>
          Calcula la autonomía real de tu vehículo: carga la batería al 100 %,
          rueda hasta agotarla (o hasta un nivel bajo conocido) y registra los
          km recorridos. Con esos datos EvoRange estima cuántos km rinde una
          carga completa.
        </Muted>
      </Card>

      <Card>
        <Muted>Pasos</Muted>
        <Text style={s.text}>1. Carga al 100 %</Text>
        <Muted>
          Marca «Carga completa» para empezar un ciclo con la batería llena.
        </Muted>
        <Text style={s.text}>2. Registra los km</Text>
        <Muted>
          Viaja normalmente (con GPS o en modo manual). Los km se acumulan en el
          ciclo abierto.
        </Muted>
        <Text style={s.text}>3. Indica el nivel final</Text>
        <Muted>
          Cuando la batería esté baja, elige cuántas barras quedan (o el SOC
          real). Cuantos más km y menos batería restante, más fiable el cálculo.
        </Muted>
      </Card>

      <Card>
        <Muted>Ciclo actual</Muted>
        <Text style={s.text}>
          Km recorridos: {c ? c.kmTotal.toFixed(1) : "--"}
        </Text>
      </Card>

      {c ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {hasSoc ? (
              <Chip
                label={"SOC real (" + bat.last!.soc + " %)"}
                active={useSoc}
                onPress={() => {
                  setUseSoc(true);
                  setBars(null);
                }}
              />
            ) : null}
            {Array.from({ length: totalBars + 1 }, (_, i) => totalBars - i).map(
              (n) => (
                <Chip
                  key={n}
                  label={n + " barras"}
                  active={!useSoc && bars === n}
                  onPress={() => {
                    setBars(n);
                    setUseSoc(false);
                  }}
                />
              ),
            )}
          </View>
          <Muted>Condiciones de la prueba</Muted>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(set?.gears ?? []).map((g, i) => (
              <Chip
                key={g.name}
                label={g.name}
                active={gearIdx === i}
                onPress={() => setGearIdx(i)}
              />
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(set?.weightPresets ?? []).map((w, i) => (
              <Chip
                key={w.label}
                label={w.label}
                active={weightIdx === i}
                onPress={() => setWeightIdx(i)}
              />
            ))}
          </View>
          {preview != null ? (
            <Card>
              <Muted>Autonomía estimada para una carga completa</Muted>
              <Text style={s.big}>{preview.toFixed(1)} km</Text>
            </Card>
          ) : null}
          <Btn label="Calcular y guardar autonomía" onPress={apply} />
          <Muted>
            Con menos del 20 % de batería usada la muestra se descarta por poco
            fiable.
          </Muted>
        </>
      ) : (
        <EmptyState text="No hay un ciclo activo. Marca una «Carga completa» al 100 % para empezar la prueba." />
      )}
    </ScrollView>
  );
}
