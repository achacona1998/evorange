import React, { useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  Switch,
  View,
  KeyboardAvoidingView,
  Linking,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Chip, Collapsible, Muted, s } from "@/ui/components";
import { VehicleForm, type VehicleFormValue } from "@/ui/VehicleForm";
import { colors, space } from "@/ui/theme";
import { formatDate } from "@/ui/format";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { useSettings, useRefresh, useBattery } from "@/state/queries";
import {
  saveSetting,
  type MeasureMode,
} from "@/data/repositories/settingsRepo";
import {
  exportCsv,
  exportChargesCsv,
  exportBackup,
  importBackup,
} from "@/data/export/backup";
import { scheduleIdleReminder } from "@/platform/notifications";
import {
  enableWatch,
  stopTracking,
  stopWatch,
} from "@/platform/tracking/service";
import { endTrip, getActiveTrip } from "@/data/repositories/chargeRepo";
import { resetAll } from "@/data/repositories/resetRepo";
import { resolveParams } from "@/domain/consumption";

// Documentos legales publicados junto a la landing (GitHub Pages).
const PRIVACY_URL = "https://achacona1998.github.io/evorange/privacidad.html";
const TERMS_URL = "https://achacona1998.github.io/evorange/terminos.html";

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const bat = useBattery();
  const { show } = useSnackbar();
  const dlg = useDialog();
  const [range, setRange] = useState("");
  const [reserve, setReserve] = useState("");
  const [batBars, setBatBars] = useState("4");
  const [idle, setIdle] = useState("");
  const [autoTrip, setAutoTrip] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState("6");
  const [autoDist, setAutoDist] = useState("150");
  const [autoStop, setAutoStop] = useState("5");
  const [measure, setMeasure] = useState<MeasureMode>("gps");
  const [odo, setOdo] = useState("");
  const [vehicle, setVehicle] = useState<VehicleFormValue>({
    vehicleTareKg: 0,
    riderKg: 75,
    paxKg: 75,
    batteryVoltage: 0,
    batteryAh: 0,
    motorW: 0,
    topSpeedKmh: 0,
    gears: [
      { name: "1ª", speedKmh: 15 },
      { name: "2ª", speedKmh: 25 },
      { name: "3ª", speedKmh: 38 },
    ],
  });
  // Sincroniza el formulario con los ajustes cargados durante el render
  // (patrón recomendado por React en lugar de setState dentro de un efecto).
  const [synced, setSynced] = useState<typeof set>(undefined);
  if (set && set !== synced) {
    setSynced(set);
    setRange(String(set.rangeKm));
    setReserve(String(Math.round(set.reserve * 100)));
    setBatBars(String(set.batteryBars));
    setIdle(String(set.idleDays));
    setAutoTrip(set.autoTrip);
    setAutoSpeed(String(set.autoStartSpeedKmh));
    setAutoDist(String(set.autoStartDistanceM));
    setAutoStop(String(set.autoStopMinutes));
    setMeasure(set.measureMode);
    setOdo(set.odometerKm > 0 ? String(set.odometerKm) : "");
    setVehicle({
      vehicleTareKg: set.vehicleTareKg,
      riderKg: set.riderKg,
      paxKg: set.paxKg,
      batteryVoltage: set.batteryVoltage,
      batteryAh: set.batteryAh,
      motorW: set.motorW,
      topSpeedKmh: set.topSpeedKmh,
      gears: set.gears,
    });
  }

  const save = async () => {
    const rv = Number(range.replace(",", "."));
    if (!isFinite(rv) || rv <= 0)
      return dlg.alert(
        "Autonomía inválida",
        "Escribe un número mayor que 0 en «Autonomía inicial».",
      );
    const rsv = Number(reserve.replace(",", "."));
    if (!isFinite(rsv) || rsv < 0 || rsv > 50)
      return dlg.alert(
        "Reserva inválida",
        "La reserva de seguridad debe estar entre 0 y 50 %.",
      );
    const days = Math.max(0, Math.floor(Number(idle) || 0));
    await saveSetting("rangeKm", rv);
    await saveSetting("reserve", rsv / 100);
    await saveSetting(
      "batteryBars",
      Math.max(1, Math.min(12, Math.round(Number(batBars) || 4))),
    );
    await saveSetting("idleDays", days);
    await saveSetting("autoStartSpeedKmh", Math.max(1, Number(autoSpeed) || 6));
    await saveSetting(
      "autoStartDistanceM",
      Math.max(10, Number(autoDist) || 150),
    );
    await saveSetting("autoStopMinutes", Math.max(1, Number(autoStop) || 5));
    await saveSetting("autoTrip", autoTrip);
    await saveSetting("measureMode", measure);
    // Odómetro real de la moto: solo se sella la fecha cuando el valor cambia.
    const odoVal = Math.max(0, Number(odo.replace(",", ".")) || 0);
    await saveSetting("odometerKm", odoVal);
    if (set && odoVal !== set.odometerKm)
      await saveSetting("odometerAt", Date.now());
    await saveSetting("vehicleTareKg", vehicle.vehicleTareKg);
    await saveSetting("riderKg", vehicle.riderKg);
    await saveSetting("paxKg", vehicle.paxKg);
    await saveSetting("batteryVoltage", vehicle.batteryVoltage);
    await saveSetting("batteryAh", vehicle.batteryAh);
    await saveSetting("motorW", vehicle.motorW);
    await saveSetting("topSpeedKmh", vehicle.topSpeedKmh);
    await saveSetting("gears", vehicle.gears);
    // Si se quitaron marchas, la selección de Inicio no puede quedar fuera.
    if (set) {
      const gi = Math.min(set.selectedGear, vehicle.gears.length - 1);
      if (gi !== set.selectedGear)
        await saveSetting("selectedGear", Math.max(0, gi));
      // La autonomía inicial se interpreta en las condiciones de referencia. Si
      // el usuario la cambia, se recalcula la referencia con su selección
      // actual; si no, se conserva para que los chips de marcha/peso sigan
      // escalando el total.
      const ref = {
        speedKmh: vehicle.gears[Math.max(0, gi)]?.speedKmh || 25,
        weightKg: set.weightPresets[set.selectedWeight]?.kg || 75,
      };
      const changed = Math.abs(rv - set.rangeKm) > 1e-9;
      await saveSetting(
        "rangeModel",
        changed
          ? {
              ...resolveParams(vehicle.topSpeedKmh, ref),
              corrections: set.rangeModel.corrections,
            }
          : set.rangeModel,
      );
    }
    // En modo manual la distancia la escribe la persona, así que no debe quedar
    // un viaje a medias ni el GPS de máxima precisión corriendo (quedaría
    // "pegado" e inalcanzable desde Inicio). Se cierra el viaje activo
    // conservando los km ya medidos antes de resolver la vigilancia.
    if (measure === "manual" && (await getActiveTrip())) {
      await endTrip();
      await stopTracking();
    }
    if (autoTrip) {
      try {
        await enableWatch();
      } catch (e) {
        // Sin permisos de ubicación en segundo plano no hay vigilancia posible:
        // se revierte el ajuste y se guía al usuario a concederlos.
        if (String((e as Error).message).startsWith("PERMISO")) {
          await saveSetting("autoTrip", false);
          setAutoTrip(false);
          refresh();
          router.push("/permissions");
          return;
        }
        throw e;
      }
    } else {
      await stopWatch();
    }
    await scheduleIdleReminder(days);
    refresh();
    show({ message: "Ajustes guardados" });
  };
  const restore = () =>
    dlg.confirm({
      title: "Importar respaldo",
      message: "Esto reemplaza TODOS los datos actuales. ¿Continuar?",
      confirmLabel: "Reemplazar",
      danger: true,
      onConfirm: async () => {
        try {
          dlg.alert(
            (await importBackup()) ? "Respaldo importado" : "No se importó",
          );
          refresh();
        } catch {
          dlg.alert("Archivo inválido");
        }
      },
    });
  const reset = () =>
    dlg.confirm({
      title: "Restablecer app",
      message:
        "Se borrarán TODOS los datos: viajes, cargas, calibraciones, mantenimiento y ajustes. Esto no se puede deshacer.",
      confirmLabel: "Continuar",
      danger: true,
      onConfirm: () =>
        dlg.confirm({
          title: "Confirmar borrado total",
          message: "¿Seguro que quieres dejar la app como nueva?",
          confirmLabel: "Sí, borrar todo",
          danger: true,
          onConfirm: async () => {
            await resetAll();
            refresh();
            show({ message: "App restablecida" });
            // Deja la app como recién instalada: vuelve al onboarding.
            router.replace("/onboarding");
          },
        }),
    });
  const input = {
    color: colors.text,
    fontSize: 18,
    borderBottomWidth: 1,
    borderColor: colors.glassBorder,
  };
  // Reloj para evaluar el silencio de avisos sin llamar a Date.now() en render.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  // Campos dependientes del switch de detección automática.
  const dim = { opacity: 0.5 };
  // Aviso de movimiento silenciado temporalmente.
  const mutedUntil = set?.motionMutedUntil ?? null;
  const muted = mutedUntil != null && now < mutedUntil;
  const fmtTime = (ts: number) => {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return hh + ":" + mm;
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        style={s.screen}
        contentContainerStyle={{
          gap: 12,
          paddingBottom: space.lg,
        }}>
        <Collapsible title="Autonomía y reserva">
          <Card>
            <Text style={s.text}>Autonomía inicial (km)</Text>
            <TextInput
              value={range}
              onChangeText={setRange}
              keyboardType="numeric"
              style={input}
            />
            <Text style={s.text}>Reserva de seguridad (%)</Text>
            <TextInput
              value={reserve}
              onChangeText={setReserve}
              keyboardType="numeric"
              style={input}
            />
            <Muted>
              Margen que no cuentas para no quedarte sin batería. La autonomía
              útil es la autonomía × (1 − reserva).
            </Muted>
            <Text style={s.text}>Barras de la batería (tablero)</Text>
            <TextInput
              value={batBars}
              onChangeText={setBatBars}
              keyboardType="numeric"
              style={input}
            />
            <Text style={s.text}>
              Aviso de inactividad (días, 0 = desactivado)
            </Text>
            <TextInput
              value={idle}
              onChangeText={setIdle}
              keyboardType="numeric"
              style={input}
            />
            <Muted>
              Empieza con un valor conservador y deja que la calibración lo
              ajuste.
            </Muted>
          </Card>
        </Collapsible>
        <Collapsible title="Detección automática">
          <Card>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}>
              <Text style={s.text}>Detección automática de viaje</Text>
              <Switch value={autoTrip} onValueChange={setAutoTrip} />
            </View>
            <Muted>
              Detecta movimiento y te avisa con una notificación para que
              decidas iniciar el viaje (nunca lo inicia solo). Cierra el viaje
              tras la inactividad. Consume más batería porque exige ubicación
              siempre activa.
            </Muted>
            <Text style={[s.text, !autoTrip && dim]}>
              Velocidad para avisar (km/h)
            </Text>
            <TextInput
              value={autoSpeed}
              onChangeText={setAutoSpeed}
              keyboardType="numeric"
              editable={autoTrip}
              style={[input, !autoTrip && dim]}
            />
            <Text style={[s.text, !autoTrip && dim]}>
              Distancia para avisar (m)
            </Text>
            <TextInput
              value={autoDist}
              onChangeText={setAutoDist}
              keyboardType="numeric"
              editable={autoTrip}
              style={[input, !autoTrip && dim]}
            />
            <Text style={[s.text, !autoTrip && dim]}>
              Minutos en reposo para cerrar
            </Text>
            <TextInput
              value={autoStop}
              onChangeText={setAutoStop}
              keyboardType="numeric"
              editable={autoTrip}
              style={[input, !autoTrip && dim]}
            />
            <Muted>
              Activa la detección para editar estos valores. Se guardan con el
              botón «Guardar» de abajo.
            </Muted>
            {muted ? (
              <>
                <Muted>
                  Avisos silenciados hasta las {fmtTime(mutedUntil ?? 0)}.
                </Muted>
                <Btn
                  label="Reactivar avisos"
                  kind="ghost"
                  onPress={async () => {
                    await saveSetting("motionMutedUntil", null);
                    refresh();
                    show({ message: "Avisos reactivados" });
                  }}
                />
              </>
            ) : (
              <Btn
                label="Silenciar avisos 8 h"
                kind="ghost"
                onPress={async () => {
                  await saveSetting(
                    "motionMutedUntil",
                    Date.now() + 8 * 3600_000,
                  );
                  refresh();
                  show({ message: "Avisos silenciados 8 h" });
                }}
              />
            )}
          </Card>
        </Collapsible>
        <Collapsible title="Medición de distancia">
          <Card>
            <Muted>
              GPS: mide la distancia automáticamente con la ubicación. Manual:
              tú escribes los km al terminar cada viaje (no usa GPS ni pide
              permisos).
            </Muted>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Chip
                label="GPS"
                active={measure === "gps"}
                onPress={() => setMeasure("gps")}
              />
              <Chip
                label="Manual"
                active={measure === "manual"}
                onPress={() => setMeasure("manual")}
              />
            </View>
          </Card>
        </Collapsible>
        <Collapsible title="Batería (BMS)">
          <Card>
            <Muted>
              {bat.enabled
                ? bat.deviceName
                  ? "Vinculada: " + bat.deviceName
                  : "Activada, sin dispositivo vinculado."
                : bat.deviceId
                  ? "Vinculada pero desactivada."
                  : "Lectura por Bluetooth desactivada."}
            </Muted>
            <Btn
              label="Gestionar batería (BMS)"
              kind="ghost"
              onPress={() => router.push("/bms")}
            />
          </Card>
        </Collapsible>
        <Collapsible title="Vehículo">
          <VehicleForm value={vehicle} onChange={setVehicle} />
        </Collapsible>
        <Collapsible title="Odómetro del vehículo">
          <Card>
            <Text style={s.text}>Kilómetros totales de la moto (km)</Text>
            <TextInput
              value={odo}
              onChangeText={setOdo}
              keyboardType="numeric"
              placeholder="p. ej. 12500"
              placeholderTextColor={colors.muted}
              style={input}
            />
            <Muted>
              Es el total que marca el cuentakilómetros de la moto. Déjalo en
              blanco si no lo conoces. Al actualizarlo se guarda la fecha, para
              poder comparar después con los km que la app ha contabilizado.
            </Muted>
            {set?.odometerAt ? (
              <Muted>Última actualización: {formatDate(set.odometerAt)}</Muted>
            ) : null}
          </Card>
        </Collapsible>
        <Collapsible title="Datos y respaldo">
          <Btn label="Exportar viajes a CSV" kind="ghost" onPress={exportCsv} />
          <Btn
            label="Exportar cargas a CSV"
            kind="ghost"
            onPress={exportChargesCsv}
          />
          <Btn
            label="Crear respaldo (JSON)"
            kind="ghost"
            onPress={exportBackup}
          />
          <Btn label="Importar respaldo" kind="ghost" onPress={restore} />
        </Collapsible>
        <Collapsible title="Sistema">
          <Btn
            label="Permisos de ubicación"
            kind="ghost"
            onPress={() => router.push("/permissions")}
          />
          <Btn
            label="Evitar que el sistema cierre la app"
            kind="ghost"
            onPress={() => router.push("/battery-guide")}
          />
          {__DEV__ ? (
            <Btn
              label="Diagnóstico"
              kind="ghost"
              onPress={() => router.push("/debug")}
            />
          ) : null}
        </Collapsible>
        <Collapsible title="Acerca de">
          <Muted>EvoRange v1.0.0 · hecho por Achadev.</Muted>
          <Btn
            label="Política de privacidad"
            kind="ghost"
            onPress={() => Linking.openURL(PRIVACY_URL)}
          />
          <Btn
            label="Términos y condiciones"
            kind="ghost"
            onPress={() => Linking.openURL(TERMS_URL)}
          />
        </Collapsible>
        <Collapsible title="Zona peligrosa">
          <Muted>
            Borra todos los datos (viajes, cargas, calibraciones, mantenimiento
            y ajustes) y deja la app como recién instalada.
          </Muted>
          <Btn label="Restablecer app" kind="danger" onPress={reset} />
        </Collapsible>
      </ScrollView>
      {/* Botón único de guardado, fijo al pie de la pantalla. La safe-area va
          como padding del contenedor (para que el fondo la cubra) y el botón
          queda con el mismo padding arriba y abajo. */}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.glassBorder,
          backgroundColor: colors.bg,
          paddingBottom: insets.bottom,
        }}>
        <View
          style={{
            paddingHorizontal: space.md,
            paddingTop: space.sm,
            paddingBottom: space.sm,
          }}>
          <Btn label="Guardar" onPress={save} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
