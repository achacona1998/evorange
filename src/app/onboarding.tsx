import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Btn, Card, Chip, Muted, s } from "@/ui/components";
import { useDialog } from "@/ui/Dialog";
import { VehicleForm, type VehicleFormValue } from "@/ui/VehicleForm";
import { colors, space, type } from "@/ui/theme";
import {
  saveSetting,
  deriveWeightPresets,
} from "@/data/repositories/settingsRepo";
import { resolveParams } from "@/domain/consumption";
import { enableWatch } from "@/platform/tracking/service";
import { permissionStatus } from "@/platform/permissions";
import { scheduleIdleReminder } from "@/platform/notifications";
import { useRefresh } from "@/state/queries";

// Pasos del asistente: bienvenida, autonomía, reserva, barras, detección,
// medición de distancia, inactividad, vehículo y permisos.
const STEPS = 9;

const statusLabel = (v: string) =>
  v === "granted" ? "Concedido" : v === "denied" ? "Denegado" : "Sin decidir";

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const refresh = useRefresh();
  const dlg = useDialog();

  const [step, setStep] = useState(0);
  const [range, setRange] = useState("60");
  const [reserve, setReserve] = useState("15");
  const [bars, setBars] = useState("4");
  const [autoTrip, setAutoTrip] = useState(false);
  const [measure, setMeasure] = useState<"gps" | "manual">("gps");
  const [speed, setSpeed] = useState("6");
  const [dist, setDist] = useState("150");
  const [idle, setIdle] = useState("14");
  const [perm, setPerm] = useState({ fg: "?", bg: "?", nt: "?" });
  const [busy, setBusy] = useState(false);
  const [vehicle, setVehicle] = useState<VehicleFormValue>({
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

  // Entrada suave de cada paso (curva sin saltos bruscos).
  const [anim] = useState(() => new Animated.Value(1));
  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 260,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();
  }, [step, anim]);

  // Estado de permisos al llegar al último paso.
  useEffect(() => {
    if (step !== STEPS - 1) return;
    permissionStatus()
      .then(setPerm)
      .catch(() => {});
  }, [step]);

  const next = () => {
    if (step === 1) {
      const v = Number(range.replace(",", "."));
      if (!isFinite(v) || v <= 0)
        return dlg.alert(
          "Autonomía inválida",
          "Escribe un número mayor que 0.",
        );
    }
    if (step === 2) {
      const v = Number(reserve.replace(",", "."));
      if (!isFinite(v) || v < 0 || v > 50)
        return dlg.alert(
          "Reserva inválida",
          "La reserva de seguridad debe estar entre 0 y 50 %.",
        );
    }
    setStep((x) => Math.min(STEPS - 1, x + 1));
  };
  const back = () => setStep((x) => Math.max(0, x - 1));

  const finish = async (skip: boolean) => {
    setBusy(true);
    try {
      if (!skip) {
        const days = Math.max(0, Math.floor(Number(idle) || 0));
        await saveSetting("rangeKm", Number(range.replace(",", ".")));
        await saveSetting("reserve", Number(reserve.replace(",", ".")) / 100);
        await saveSetting("measureMode", measure);
        await saveSetting(
          "batteryBars",
          Math.max(1, Math.min(12, Math.round(Number(bars) || 4))),
        );
        await saveSetting("autoStartSpeedKmh", Math.max(1, Number(speed) || 6));
        await saveSetting(
          "autoStartDistanceM",
          Math.max(10, Number(dist) || 150),
        );
        await saveSetting("idleDays", days);
        await saveSetting("autoTrip", autoTrip);
        if (autoTrip) {
          try {
            await enableWatch();
          } catch (e) {
            // Sin permisos de segundo plano no hay vigilancia: se desactiva la
            // detección para no dejarla prometida.
            if (String((e as Error).message).startsWith("PERMISO")) {
              await saveSetting("autoTrip", false);
            }
          }
          await scheduleIdleReminder(days);
        }
        await saveSetting("riderKg", vehicle.riderKg);
        await saveSetting("paxKg", vehicle.paxKg);
        await saveSetting("batteryVoltage", vehicle.batteryVoltage);
        await saveSetting("batteryAh", vehicle.batteryAh);
        await saveSetting("motorW", vehicle.motorW);
        await saveSetting("topSpeedKmh", vehicle.topSpeedKmh);
        await saveSetting("gears", vehicle.gears);
      }
      // La autonomía inicial se interpreta válida en las condiciones por defecto
      // (marcha 1 y peso «Solo», que es el conductor): así Inicio muestra ese
      // mismo número y solo lo escala al cambiar de marcha o de peso. Se fija
      // también al omitir, para que la estimación no arranque descuadrada.
      const presets = deriveWeightPresets(vehicle);
      await saveSetting("rangeModel", {
        ...resolveParams(vehicle.topSpeedKmh, {
          speedKmh: vehicle.gears[0]?.speedKmh || 25,
          weightKg: presets[0]?.kg || 75,
        }),
        corrections: {},
      });
      await saveSetting("onboarded", true);
      refresh();
      router.replace("/");
    } finally {
      setBusy(false);
    }
  };

  const input = {
    color: colors.text,
    fontSize: 18,
    borderBottomWidth: 1,
    borderColor: colors.glassBorder,
  };
  const dim = { opacity: 0.5 };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <Card>
            <Text style={h.title}>Bienvenido a EvoRange</Text>
            <Muted>
              EvoRange estima la autonomía de tu bicimoto y registra tus viajes.
              Configura lo básico en un minuto; después podrás cambiarlo en
              Ajustes.
            </Muted>
          </Card>
        );
      case 1:
        return (
          <Card>
            <Text style={h.title}>Autonomía inicial</Text>
            <Muted>
              ¿Cuántos km crees que rinde tu bicimoto con la batería llena?
              Empezaremos con este valor; la calibración lo ajustará con el uso.
            </Muted>
            <Text style={s.text}>Kilómetros</Text>
            <TextInput
              value={range}
              onChangeText={setRange}
              keyboardType="numeric"
              style={input}
            />
          </Card>
        );
      case 2:
        return (
          <Card>
            <Text style={h.title}>Reserva de seguridad</Text>
            <Muted>
              Margen que prefieres no gastar para no quedarte sin batería. 15 %
              es un buen punto de partida.
            </Muted>
            <Text style={s.text}>Porcentaje (%)</Text>
            <TextInput
              value={reserve}
              onChangeText={setReserve}
              keyboardType="numeric"
              style={input}
            />
          </Card>
        );
      case 3:
        return (
          <Card>
            <Text style={h.title}>Barras de la batería</Text>
            <Muted>
              ¿Cuántas barras tiene el indicador de tu batería? Se usa para
              calibrar la autonomía con precisión.
            </Muted>
            <Text style={s.text}>Barras</Text>
            <TextInput
              value={bars}
              onChangeText={setBars}
              keyboardType="numeric"
              style={input}
            />
          </Card>
        );
      case 4:
        return (
          <Card>
            <Text style={h.title}>Detección automática</Text>
            <View style={h.rowBetween}>
              <Text style={s.text}>Detectar inicio de viaje</Text>
              <Switch value={autoTrip} onValueChange={setAutoTrip} />
            </View>
            <Muted>
              Detecta movimiento y te avisa para que decidas iniciar el viaje
              (nunca lo inicia solo). Consume más batería porque exige ubicación
              siempre activa.
            </Muted>
            <Text style={[s.text, !autoTrip && dim]}>
              Velocidad para avisar (km/h)
            </Text>
            <TextInput
              value={speed}
              onChangeText={setSpeed}
              keyboardType="numeric"
              editable={autoTrip}
              style={[input, !autoTrip && dim]}
            />
            <Text style={[s.text, !autoTrip && dim]}>
              Distancia para avisar (m)
            </Text>
            <TextInput
              value={dist}
              onChangeText={setDist}
              keyboardType="numeric"
              editable={autoTrip}
              style={[input, !autoTrip && dim]}
            />
          </Card>
        );
      case 5:
        return (
          <Card>
            <Text style={h.title}>Medición de distancia</Text>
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
        );
      case 6:
        return (
          <Card>
            <Text style={h.title}>Aviso de inactividad</Text>
            <Muted>
              Te recordaremos hacer una carga si pasan muchos días sin usar la
              bicimoto. Escribe 0 para desactivarlo.
            </Muted>
            <Text style={s.text}>Días</Text>
            <TextInput
              value={idle}
              onChangeText={setIdle}
              keyboardType="numeric"
              style={input}
            />
          </Card>
        );
      case 7:
        return (
          <Card>
            <Text style={h.title}>Tu vehículo</Text>
            <Muted>
              Estos datos afinan la autonomía según el peso y la marcha. Puedes
              omitirlos y completarlos luego en Ajustes.
            </Muted>
          </Card>
        );
      default:
        return (
          <Card>
            <Text style={h.title}>Permisos</Text>
            <Muted>
              {measure === "manual"
                ? "Elegiste el modo Manual: no hace falta GPS ni ubicación. Concede los permisos solo si quieres activar la detección automática de viaje."
                : "La ubicación se usa solo para sumar los kilómetros; los datos se quedan en tu teléfono. Para contar km con la pantalla apagada Android pide ubicación «todo el tiempo»."}
            </Muted>
            <Text style={s.text}>Ubicación: {statusLabel(perm.fg)}</Text>
            <Text style={s.text}>Segundo plano: {statusLabel(perm.bg)}</Text>
            <Text style={s.text}>Notificaciones: {statusLabel(perm.nt)}</Text>
            <Btn
              label="Permitir ubicación"
              kind="ghost"
              onPress={async () => {
                await Location.requestForegroundPermissionsAsync();
                await Location.requestBackgroundPermissionsAsync();
                setPerm(await permissionStatus());
              }}
            />
            <Btn
              label="Permitir notificaciones"
              kind="ghost"
              onPress={async () => {
                await Notifications.requestPermissionsAsync();
                setPerm(await permissionStatus());
              }}
            />
            {autoTrip ? (
              <Muted>
                Activaste la detección automática: concede la ubicación para que
                funcione.
              </Muted>
            ) : (
              <Muted>
                La detección automática está desactivada; puedes continuar sin
                conceder permisos.
              </Muted>
            )}
          </Card>
        );
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View style={[h.root, { paddingTop: insets.top + space.sm }]}>
        {/* Barra superior: progreso + omitir. */}
        <View style={h.top}>
          <View style={h.progress}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={[h.seg, i <= step && h.segOn]} />
            ))}
          </View>
          <Pressable
            onPress={() => finish(true)}
            disabled={busy}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Omitir configuración">
            <Text style={h.skip}>Omitir</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={h.content}
          keyboardShouldPersistTaps="handled">
          <Animated.View
            style={{
              opacity: anim,
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, 0],
                  }),
                },
              ],
            }}>
            {renderStep()}
          </Animated.View>
          {step === 7 ? (
            <VehicleForm value={vehicle} onChange={setVehicle} />
          ) : null}
        </ScrollView>

        {/* Pie fijo: atrás + siguiente/finalizar. */}
        <View style={[h.footer, { paddingBottom: insets.bottom + space.sm }]}>
          {step > 0 ? <Btn label="Atrás" kind="ghost" onPress={back} /> : null}
          <View style={h.grow}>
            <Btn
              label={step === STEPS - 1 ? "Finalizar" : "Siguiente"}
              onPress={step === STEPS - 1 ? () => finish(false) : next}
            />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const h = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: space.md },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingVertical: space.sm,
  },
  progress: { flex: 1, flexDirection: "row", gap: 6 },
  seg: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.track,
  },
  segOn: { backgroundColor: colors.accent2 },
  skip: { color: colors.muted, fontSize: type.small, fontWeight: "700" },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: space.md,
    // Separa las tarjetas (p. ej. las del formulario del vehículo).
    gap: space.sm,
  },
  title: {
    color: colors.text,
    fontSize: type.title,
    fontWeight: "800",
    marginBottom: space.xs,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
  },
  grow: { flex: 1 },
});
