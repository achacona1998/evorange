import React, { useState } from "react";
import { View, Text, Switch, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Muted, s } from "@/ui/components";
import { useDialog } from "@/ui/Dialog";
import { colors } from "@/ui/theme";
import { timeAgo } from "@/ui/format";
import { useBattery, useRefresh } from "@/state/queries";
import {
  clearBms,
  linkBms,
  saveBattery,
  setBmsEnabled,
  setBmsUseForRange,
} from "@/data/repositories/bmsRepo";
import {
  describeBleError,
  readBasicInfo,
  requestBlePermissions,
  scanDevices,
  stopScan,
  type BmsDevice,
} from "@/platform/bms/client";

const row = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "space-between" as const,
};

export default function Bms() {
  const insets = useSafeAreaInsets();
  const bat = useBattery();
  const refresh = useRefresh();
  const dlg = useDialog();
  const [devices, setDevices] = useState<BmsDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scan = async () => {
    setError(null);
    setDevices([]);
    if (!(await requestBlePermissions())) {
      setError("Permisos de Bluetooth denegados");
      return;
    }
    setScanning(true);
    try {
      const found = await scanDevices((d) =>
        setDevices((prev) =>
          prev.some((x) => x.id === d.id) ? prev : [...prev, d],
        ),
      );
      setDevices(found);
    } catch (e) {
      setError(describeBleError(e));
    } finally {
      setScanning(false);
    }
  };

  const link = async (d: BmsDevice) => {
    stopScan();
    setBusy(true);
    setError(null);
    try {
      await linkBms(d.id, d.name);
      const reading = await readBasicInfo(d.id);
      await saveBattery(reading);
      await setBmsEnabled(true);
      dlg.alert("Batería vinculada", "SOC actual: " + reading.soc + "%");
    } catch (e) {
      // La vinculación se guarda aunque falle la lectura, para poder reintentar.
      setError(describeBleError(e));
    } finally {
      setScanning(false);
      setBusy(false);
      refresh();
    }
  };

  const readNow = async () => {
    if (!bat.deviceId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const reading = await readBasicInfo(bat.deviceId);
      await saveBattery(reading);
      refresh();
    } catch (e) {
      setError(describeBleError(e));
    } finally {
      setBusy(false);
    }
  };

  const toggleEnabled = async (on: boolean) => {
    if (on && !bat.deviceId) {
      dlg.alert("Sin batería vinculada", "Vincula tu BMS primero.");
      return;
    }
    await setBmsEnabled(on);
    refresh();
  };

  const unlink = () =>
    dlg.confirm({
      title: "Desvincular",
      message: "¿Olvidar la batería y su última lectura?",
      confirmLabel: "Desvincular",
      danger: true,
      onConfirm: async () => {
        await clearBms();
        await setBmsEnabled(false);
        refresh();
      },
    });

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 16 }}>
      <Card>
        <View style={row}>
          <Text style={s.text}>Leer batería por Bluetooth</Text>
          <Switch value={bat.enabled} onValueChange={toggleEnabled} />
        </View>
        <Muted>
          {bat.deviceId
            ? "Vinculada: " + (bat.deviceName ?? bat.deviceId)
            : "Todavía no hay ninguna batería vinculada."}
        </Muted>
        <Btn
          label={bat.deviceId ? "Cambiar batería" : "Vincular batería"}
          onPress={scan}
        />
        {bat.deviceId ? (
          <Btn label="Desvincular" kind="danger" onPress={unlink} />
        ) : null}
      </Card>

      {/* Error inline junto a la acción: visible sin depender del scroll. */}
      {error ? (
        <Card>
          <Text style={{ color: colors.crit }}>{error}</Text>
        </Card>
      ) : null}

      {scanning || devices.length > 0 ? (
        <Card>
          <Text style={s.text}>Dispositivos cercanos</Text>
          <Muted>
            {scanning
              ? "Buscando… acércate a la batería."
              : "Toca tu BMS para vincularlo."}
          </Muted>
          {devices.map((d) => (
            <Btn
              key={d.id}
              label={d.name ?? d.id}
              kind="ghost"
              onPress={() => link(d)}
            />
          ))}
          {scanning && devices.length === 0 ? (
            <Muted>La búsqueda se detiene sola en unos segundos.</Muted>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <Text style={s.text}>Última lectura</Text>
        {busy ? <Muted>Leyendo…</Muted> : null}
        {bat.last ? (
          <View style={{ gap: 4 }}>
            <Text style={s.big}>{bat.last.soc}%</Text>
            <Muted>
              Voltaje: {(bat.last.voltageMv / 1000).toFixed(2)} V · Corriente:{" "}
              {(bat.last.currentMa / 1000).toFixed(2)} A
            </Muted>
            <Muted>
              Capacidad: {bat.last.remainingCapacityAh.toFixed(2)} /{" "}
              {bat.last.nominalCapacityAh.toFixed(2)} Ah · Ciclos:{" "}
              {bat.last.cycles}
            </Muted>
            <Muted>
              Temperatura:{" "}
              {bat.last.tempMaxC != null
                ? bat.last.tempMaxC.toFixed(1) + " °C"
                : "—"}
            </Muted>
            <Muted>Leída {timeAgo(bat.last.at)}</Muted>
          </View>
        ) : (
          <Muted>
            Aún no hay lecturas. Vincula la batería y pulsa «Leer ahora».
          </Muted>
        )}
        {bat.deviceId ? (
          <Btn label="Leer ahora" kind="ghost" onPress={readNow} />
        ) : null}
      </Card>

      <Card>
        <View style={row}>
          <Text style={s.text}>Usar SOC real para la autonomía</Text>
          <Switch
            value={bat.useForRange}
            onValueChange={async (v) => {
              await setBmsUseForRange(v);
              refresh();
            }}
          />
        </View>
        <Muted>
          Al calibrar, usa el porcentaje real de la batería en vez de las barras
          del tablero. Es más preciso.
        </Muted>
      </Card>
    </ScrollView>
  );
}
