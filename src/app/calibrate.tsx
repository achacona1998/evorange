import React, { useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Chip, Muted, s } from "@/ui/components";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import {
  useBattery,
  useCharge,
  useSettings,
  useRefresh,
} from "@/state/queries";
import {
  saveSetting,
  weightPresetLabel,
} from "@/data/repositories/settingsRepo";
import { updateRange, MIN_CALIBRATION_FRACTION } from "@/domain/range";
import { usedFromSoc } from "@/domain/thresholds";
import {
  logCalibration,
  markFullCharge,
  setLevelEnd,
} from "@/data/repositories/chargeRepo";
import { consumptionRatio, type Conditions } from "@/domain/consumption";

/**
 * Vista unificada de calibración: explica el proceso, mide el ciclo en curso y
 * lleva la autonomía a las condiciones de referencia para que el número que
 * muestra Inicio cuadre con la autonomía guardada.
 *
 * No exige haber recorrido antes ni agotar la batería: cualquier tramo sirve y
 * la estimación se extrapola a carga completa. Cuanto más tramo, más precisa.
 */
export default function Calibrate() {
  const insets = useSafeAreaInsets();
  const { data: c } = useCharge();
  const { data: set } = useSettings();
  const bat = useBattery();
  const refresh = useRefresh();
  const { show } = useSnackbar();
  const dlg = useDialog();
  const [bars, setBars] = useState<number | null>(null);
  const [useSoc, setUseSoc] = useState(false);
  const [gearIdx, setGearIdx] = useState(0);
  const [weightIdx, setWeightIdx] = useState(0);
  // Arranca con la selección de Inicio (marcha y peso habituales).
  const [seeded, setSeeded] = useState(false);
  if (set && !seeded) {
    setSeeded(true);
    setGearIdx(set.selectedGear);
    setWeightIdx(set.selectedWeight);
  }

  const hasSoc = bat.useForRange && bat.last != null;
  const totalBars = set?.batteryBars ?? 4;

  const gear = set?.gears[gearIdx] ?? set?.gears[0];
  const weight = set?.weightPresets[weightIdx] ?? set?.weightPresets[0];
  const cond: Conditions | null =
    gear && weight ? { speedKmh: gear.speedKmh, weightKg: weight.kg } : null;

  // Nivel final elegido → fracción de batería usada en este ciclo.
  const fractionUsed =
    useSoc && bat.last
      ? usedFromSoc(bat.last.soc)
      : bars != null
        ? 1 - bars / totalBars
        : null;
  // Autonomía resultante, con la medición convertida a las condiciones de
  // referencia del modelo (así la marcha/peso introducidos cuentan de verdad).
  const preview =
    c && set && cond && fractionUsed != null && c.kmTotal > 0
      ? updateRange(
          set.rangeKm,
          c.kmTotal * consumptionRatio(set.rangeModel, cond),
          fractionUsed,
        )
      : null;

  // % de batería gastada en el ciclo y si alcanza el mínimo para calibrar. Por
  // debajo del mínimo la medición se descarta (ver updateRange), así que no se
  // muestra un número que no va a cambiar.
  const usedPct = fractionUsed != null ? Math.round(fractionUsed * 100) : null;
  const enough =
    fractionUsed != null && fractionUsed >= MIN_CALIBRATION_FRACTION;

  // Inicia un ciclo de medición sin obligar a un recorrido previo.
  const startCycle = async () => {
    await markFullCharge(totalBars);
    refresh();
    show({ message: "Ciclo de medición iniciado" });
  };

  const apply = async () => {
    if (!set) return;
    if (!c)
      return dlg.alert(
        "Sin ciclo de medición",
        "Inicia un ciclo de medición antes de calibrar.",
      );
    if (c.kmTotal <= 0)
      return dlg.alert(
        "Sin km medidos",
        "Recorre algunos kilómetros (GPS o modo manual) y vuelve a calibrar. Cualquier tramo sirve.",
      );
    if (fractionUsed == null)
      return dlg.alert(
        "Elige el nivel final",
        "Selecciona las barras restantes (o el SOC real) antes de aplicar.",
      );
    const used: number = fractionUsed;
    const barsLeft =
      useSoc && bat.last
        ? Math.round((1 - used) * totalBars)
        : (bars as number);
    const run = async () => {
      const kmCycleRef = cond
        ? c.kmTotal * consumptionRatio(set.rangeModel, cond)
        : c.kmTotal;
      const next = updateRange(set.rangeKm, kmCycleRef, used);
      await saveSetting("rangeKm", Math.round(next * 10) / 10);
      // Solo se guarda el nivel final; la carga se cierra con «Carga completa».
      await setLevelEnd(c.id, barsLeft);
      // Se registra la muestra siempre: refleja lo que el usuario ha probado.
      await logCalibration({
        at: Date.now(),
        chargeId: c.id,
        kmCycle: c.kmTotal,
        fractionUsed: used,
        rangeResult: next,
        weightKg: cond ? cond.weightKg : null,
        gear: gear ? gear.name : null,
      });
      refresh();
      show({ message: "Autonomía estimada: " + next.toFixed(1) + " km" });
      router.back();
    };
    if (c.levelEndBars != null)
      dlg.confirm({
        title: "Ya calibraste esta carga",
        message:
          "Calibrar otra vez puede distorsionar la estimación. ¿Continuar?",
        confirmLabel: "Continuar",
        onConfirm: run,
      });
    else await run();
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}>
      <Card>
        <Text style={s.text}>¿Para qué sirve?</Text>
        <Muted>
          Ajusta la autonomía real de tu vehículo usando lo que ya hayas
          probado. Basta con un tramo en el que hayas gastado al menos el 20 %
          de la batería: la app extrapola a una carga completa. Cuanta más
          batería gastes, más exacto será el resultado.
        </Muted>
      </Card>

      <Card>
        <Muted>Pasos</Muted>
        <Text style={s.text}>1. Ten un ciclo de medición</Text>
        <Muted>
          Si aún no hay uno, inícialo aquí abajo. No necesitas haber recorrido
          nada antes.
        </Muted>
        <Text style={s.text}>2. Rueda lo que puedas</Text>
        <Muted>
          Viaja normalmente (con GPS o en modo manual). Los km se acumulan en el
          ciclo abierto.
        </Muted>
        <Text style={s.text}>3. Indica el nivel final</Text>
        <Muted>
          Elige cuántas barras quedan (o el SOC real) y las condiciones del
          recorrido. La estimación se aplica si has gastado al menos el 20 % de
          la batería.
        </Muted>
      </Card>

      {c ? (
        <>
          <Card>
            <Muted>Ciclo actual</Muted>
            <Text style={s.text}>Km recorridos: {c.kmTotal.toFixed(1)}</Text>
          </Card>

          <Muted>Nivel final de la batería</Muted>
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

          <Muted>Condiciones del recorrido</Muted>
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
                label={weightPresetLabel(w)}
                active={weightIdx === i}
                onPress={() => setWeightIdx(i)}
              />
            ))}
          </View>

          {c.kmTotal === 0 ? (
            <Muted>
              Aún no hay km en este ciclo. Recorre algunos kilómetros (GPS o
              modo manual) y vuelve para calibrar.
            </Muted>
          ) : usedPct == null ? (
            <Muted>
              Elige el nivel final de la batería para ver la estimación.
            </Muted>
          ) : !enough ? (
            <Card>
              <Muted>Tramo insuficiente para calibrar</Muted>
              <Text style={s.text}>
                Has usado un {usedPct} % de la batería. Para estimar la
                autonomía necesitas gastar al menos el{" "}
                {Math.round(MIN_CALIBRATION_FRACTION * 100)} % (
                {Math.ceil(MIN_CALIBRATION_FRACTION * totalBars)} de tus{" "}
                {totalBars} barras). Rueda algo más o vuelve cuando baje la
                batería.
              </Text>
            </Card>
          ) : (
            <>
              {preview != null ? (
                <Card>
                  <Muted>Autonomía estimada para una carga completa</Muted>
                  <Text style={s.big}>{preview.toFixed(1)} km</Text>
                </Card>
              ) : null}
              <Btn label="Aplicar calibración" onPress={apply} />
              <Muted>
                La estimación mejora cuanto más hayas rodado antes de calibrar.
              </Muted>
            </>
          )}
        </>
      ) : (
        <Card>
          <Text style={s.text}>Aún no hay un ciclo de medición</Text>
          <Muted>
            No hace falta haber recorrido nada antes. Inicia un ciclo y mide
            desde aquí: cualquier tramo sirve y se extrapola a carga completa.
          </Muted>
          <Btn label="Iniciar ciclo de medición" onPress={startCycle} />
        </Card>
      )}
    </ScrollView>
  );
}
