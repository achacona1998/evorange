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
import { logCalibration, setLevelEnd } from "@/data/repositories/chargeRepo";

export default function Calibrate() {
  const insets = useSafeAreaInsets();
  const { data: c } = useCharge();
  const { data: set } = useSettings();
  const bat = useBattery();
  const refresh = useRefresh();
  const { show } = useSnackbar();
  const [bars, setBars] = useState<number | null>(null);
  const [useSoc, setUseSoc] = useState(false);

  const hasSoc = bat.useForRange && bat.last != null;
  const totalBars = set?.batteryBars ?? 4;

  const apply = async () => {
    if (!set) return;
    if (!c)
      return Alert.alert(
        "Sin carga activa",
        "Inicia un viaje o marca una «Carga completa» antes de calibrar.",
      );
    if (useSoc ? !hasSoc : bars == null)
      return Alert.alert(
        "Elige un nivel",
        "Selecciona las barras restantes (o el SOC real) antes de aplicar.",
      );
    const fractionUsed =
      useSoc && bat.last
        ? usedFromSoc(bat.last.soc)
        : 1 - (bars as number) / totalBars;
    const barsLeft = useSoc
      ? Math.round((1 - fractionUsed) * totalBars)
      : (bars as number);
    const run = async () => {
      const next = updateRange(set.rangeKm, c.kmTotal, fractionUsed);
      await saveSetting("rangeKm", Math.round(next * 10) / 10);
      // CORRECCION: ya no se cierra la carga aquí; solo se guarda el nivel final.
      await setLevelEnd(c.id, barsLeft);
      // Solo se registra la muestra fiable (>= 20 % de batería usada).
      if (fractionUsed >= 0.2)
        await logCalibration({
          at: Date.now(),
          chargeId: c.id,
          kmCycle: c.kmTotal,
          fractionUsed,
          rangeResult: next,
        });
      refresh();
      show({ message: "Autonomía estimada: " + next.toFixed(1) + " km" });
      router.back();
    };
    if (c.levelEndBars != null)
      Alert.alert(
        "Ya calibraste esta carga",
        "Calibrar otra vez puede distorsionar la estimación. ¿Continuar?",
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Continuar", onPress: run },
        ],
      );
    else await run();
  };
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}
    >
      <Card>
        <Text style={s.text}>
          Km recorridos en esta carga: {c ? c.kmTotal.toFixed(1) : "--"}
        </Text>
        <Muted>
          {hasSoc
            ? "Hay lectura real de la batería: puedes usar el SOC exacto o, si prefieres, las barras del tablero."
            : `Pulsa el botón de la batería y elige cuántas barras quedan encendidas. Es una referencia gruesa (cada barra, aprox. ${Math.round(100 / totalBars)} %).`}
        </Muted>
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
          <Btn label="Aplicar calibración" onPress={apply} />
          <Muted>
            Con menos del 20 % de batería usada, la muestra se descarta por poco
            fiable.
          </Muted>
        </>
      ) : (
        <EmptyState text="No hay una carga activa. Inicia un viaje o marca una «Carga completa» para poder calibrar." />
      )}
      <Btn
        label="¿Cómo medir mi autonomía real?"
        kind="ghost"
        onPress={() => router.push("/range-test")}
      />
    </ScrollView>
  );
}
