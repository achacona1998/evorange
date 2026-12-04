import React, { useState } from "react";
import { View, Text, Alert } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Chip, Muted, s } from "@/ui/components";
import { useCharge, useSettings, useRefresh } from "@/state/queries";
import { saveSetting } from "@/data/repositories/settingsRepo";
import { updateRange } from "@/domain/range";
import { logCalibration, setLevelEnd } from "@/data/repositories/chargeRepo";

export default function Calibrate() {
  const insets = useSafeAreaInsets();
  const { data: c } = useCharge();
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const [bars, setBars] = useState<number | null>(null);

  const apply = async () => {
    if (bars == null || !c || !set) return;
    const run = async () => {
      const fractionUsed = 1 - bars / 4;
      const next = updateRange(set.rangeKm, c.kmTotal, fractionUsed);
      await saveSetting("rangeKm", Math.round(next * 10) / 10);
      // CORRECCION: ya no se cierra la carga aquí; solo se guarda el nivel final.
      await setLevelEnd(c.id, bars);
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
      Alert.alert("Listo", "Autonomía estimada: " + next.toFixed(1) + " km");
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
    <View style={[s.screen, { paddingBottom: insets.bottom + 16 }]}>
      <Card>
        <Text style={s.text}>
          Km recorridos en esta carga: {c ? c.kmTotal.toFixed(1) : "--"}
        </Text>
        <Muted>
          Pulsa el botón de la batería y elige cuántas barras quedan encendidas.
          Es una referencia gruesa (cada barra, aprox. 25 %).
        </Muted>
      </Card>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {[4, 3, 2, 1, 0].map((n) => (
          <Chip
            key={n}
            label={n + " barras"}
            active={bars === n}
            onPress={() => setBars(n)}
          />
        ))}
      </View>
      <Btn label="Aplicar calibración" onPress={apply} />
      <Muted>
        Con menos del 20 % de batería usada, la muestra se descarta por poco
        fiable.
      </Muted>
    </View>
  );
}
