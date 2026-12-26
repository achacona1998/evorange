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
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";

import { Btn, NeuInput } from "@/ui/components";
import { useDialog } from "@/ui/Dialog";
import { VehicleForm, type VehicleFormValue } from "@/ui/VehicleForm";
import { space } from "@/ui/theme";

import {
  saveSetting,
  deriveWeightPresets,
} from "@/data/repositories/settingsRepo";
import { resolveParams } from "@/domain/consumption";
import { enableWatch } from "@/platform/tracking/service";
import { permissionStatus } from "@/platform/permissions";
import { scheduleIdleReminder } from "@/platform/notifications";
import { useRefresh } from "@/state/queries";

// 0 Bienvenida
// 1 Autonomía
// 2 Reserva
// 3 Barras
// 4 Detección automática
// 5 Medición
// 6 Inactividad
// 7 Vehículo
// 8 Permisos
const STEPS = 9;

const ACCENT = "#43AF56";
const NAVY = "#0E2A46";

const STEP_INFO = [
  {
    eyebrow: "BIENVENIDO",
    title: "Tu vehículo.\nBajo control.",
    description:
      "Configura EvoRange para conocer mejor tu autonomía, registrar tus recorridos y cuidar la batería de tu bicimoto.",
  },
  {
    eyebrow: "AUTONOMÍA",
    title: "¿Cuánto puedes recorrer?",
    description:
      "Indica cuántos kilómetros estimas que rinde tu bicimoto con una batería completamente cargada.",
  },
  {
    eyebrow: "SEGURIDAD",
    title: "Define tu reserva.",
    description:
      "Establece el margen de batería que prefieres conservar para evitar quedarte sin energía durante un recorrido.",
  },
  {
    eyebrow: "BATERÍA",
    title: "Configura el indicador.",
    description:
      "Indica cuántas barras tiene el indicador de batería de tu vehículo. Este dato ayudará a calibrar la autonomía.",
  },
  {
    eyebrow: "DETECCIÓN",
    title: "Reconoce tus recorridos.",
    description:
      "EvoRange puede detectar movimiento y avisarte cuando parezca que estás iniciando un viaje.",
  },
  {
    eyebrow: "DISTANCIA",
    title: "¿Cómo medimos tus km?",
    description:
      "Elige cómo quieres registrar la distancia recorrida en cada viaje.",
  },
  {
    eyebrow: "RECORDATORIOS",
    title: "Cuida tu batería.",
    description:
      "Configura un recordatorio para que EvoRange te avise cuando lleves varios días sin utilizar tu bicimoto.",
  },
  {
    eyebrow: "VEHÍCULO",
    title: "Personaliza tu bicimoto.",
    description:
      "Estos datos permiten ajustar las estimaciones según el peso, la batería y las características de tu vehículo.",
  },
  {
    eyebrow: "ÚLTIMO PASO",
    title: "Todo listo para rodar.",
    description:
      "Revisa los permisos necesarios para aprovechar las funciones de EvoRange. Puedes modificarlos posteriormente.",
  },
];

const statusLabel = (value: string) =>
  value === "granted"
    ? "Concedido"
    : value === "denied"
      ? "Denegado"
      : "Sin decidir";

type PermissionStatus = {
  fg: string;
  bg: string;
  nt: string;
};

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function StatusRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const granted = value === "granted";

  return (
    <View style={styles.statusRow}>
      <View style={styles.statusIcon}>
        <Ionicons
          name={icon}
          size={19}
          color={granted ? ACCENT : "rgba(255,255,255,0.65)"}
        />
      </View>

      <View style={styles.statusInfo}>
        <Text style={styles.statusTitle}>{label}</Text>
        <Text style={styles.statusDescription}>
          {granted ? "Disponible para EvoRange" : "Todavía no disponible"}
        </Text>
      </View>

      <View
        style={[
          styles.statusBadge,
          granted ? styles.statusGranted : styles.statusPending,
        ]}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: granted ? ACCENT : "#89929B" },
          ]}
        />
        <Text
          style={[styles.statusValue, { color: granted ? ACCENT : "#AAB1B8" }]}>
          {statusLabel(value)}
        </Text>
      </View>
    </View>
  );
}

function ModeOption({
  selected,
  icon,
  title,
  description,
  onPress,
}: {
  selected: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.modeOption, selected && styles.modeOptionSelected]}>
      <View style={[styles.modeIcon, selected && styles.modeIconSelected]}>
        <Ionicons name={icon} size={22} color={selected ? ACCENT : "#AAB4BE"} />
      </View>

      <View style={styles.modeContent}>
        <Text style={styles.modeTitle}>{title}</Text>
        <Text style={styles.modeDescription}>{description}</Text>
      </View>

      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
    </Pressable>
  );
}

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

  const [perm, setPerm] = useState<PermissionStatus>({
    fg: "?",
    bg: "?",
    nt: "?",
  });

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

  // Animación de entrada de cada etapa.
  const [anim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    anim.setValue(0);

    Animated.timing(anim, {
      toValue: 1,
      duration: 300,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();
  }, [step, anim]);

  // Consultar permisos al llegar a la última etapa.
  useEffect(() => {
    if (step !== STEPS - 1) return;

    permissionStatus()
      .then(setPerm)
      .catch(() => {});
  }, [step]);

  const next = () => {
    if (step === 1) {
      const value = Number(range.replace(",", "."));

      if (!isFinite(value) || value <= 0) {
        return dlg.alert(
          "Autonomía inválida",
          "Escribe un número mayor que 0.",
        );
      }
    }

    if (step === 2) {
      const value = Number(reserve.replace(",", "."));

      if (!isFinite(value) || value < 0 || value > 50) {
        return dlg.alert(
          "Reserva inválida",
          "La reserva de seguridad debe estar entre 0 y 50 %.",
        );
      }
    }

    setStep((current) => Math.min(STEPS - 1, current + 1));
  };

  const back = () => {
    setStep((current) => Math.max(0, current - 1));
  };

  const finish = async (skip: boolean) => {
    if (busy) return;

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
            // Si no hay permisos de segundo plano,
            // se desactiva la detección automática.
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

      // Mantener la autonomía inicial calculada con los valores
      // predeterminados, incluso cuando se omite la configuración.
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

  const renderStepContent = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.welcomePanel}>
            <View style={styles.welcomeGraphic}>
              <View style={styles.welcomeCircleOuter} />
              <View style={styles.welcomeCircleInner} />

              <View style={styles.welcomeIcon}>
                <Ionicons name="speedometer-outline" size={48} color={ACCENT} />
              </View>

              <View style={styles.welcomeSignal}>
                <Ionicons name="flash" size={16} color={ACCENT} />
              </View>
            </View>

            <View style={styles.welcomeFeatures}>
              <View style={styles.featureItem}>
                <Ionicons
                  name="battery-charging-outline"
                  size={18}
                  color={ACCENT}
                />
                <Text style={styles.featureText}>Autonomía</Text>
              </View>

              <View style={styles.featureItem}>
                <Ionicons name="navigate-outline" size={18} color={ACCENT} />
                <Text style={styles.featureText}>Recorridos</Text>
              </View>

              <View style={styles.featureItem}>
                <Ionicons name="analytics-outline" size={18} color={ACCENT} />
                <Text style={styles.featureText}>Estadísticas</Text>
              </View>
            </View>

            <Text style={styles.welcomeNote}>
              Una configuración inicial sencilla para adaptar la experiencia a
              tu vehículo.
            </Text>
          </View>
        );

      case 1:
        return (
          <View style={styles.panel}>
            <SectionLabel>AUTONOMÍA ESTIMADA</SectionLabel>

            <View style={styles.metricInput}>
              <NeuInput
                value={range}
                onChangeText={setRange}
                keyboardType="numeric"
              />
              <Text style={styles.metricUnit}>KM</Text>
            </View>

            <View style={styles.helperBox}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={ACCENT}
              />
              <Text style={styles.helperText}>
                Es una estimación inicial. EvoRange podrá ajustarla mediante la
                calibración y el uso diario.
              </Text>
            </View>
          </View>
        );

      case 2:
        return (
          <View style={styles.panel}>
            <SectionLabel>RESERVA DE SEGURIDAD</SectionLabel>

            <View style={styles.metricInput}>
              <NeuInput
                value={reserve}
                onChangeText={setReserve}
                keyboardType="numeric"
              />
              <Text style={styles.metricUnit}>%</Text>
            </View>

            <View style={styles.reservePreview}>
              <View style={styles.reserveHeader}>
                <Text style={styles.reserveTitle}>Margen reservado</Text>
                <Text style={styles.reserveValue}>
                  {reserve.trim() || "0"}%
                </Text>
              </View>

              <View style={styles.reserveTrack}>
                <View
                  style={[
                    styles.reserveFill,
                    {
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(reserve.replace(",", ".")) || 0) * 2,
                      )}%`,
                    },
                  ]}
                />
              </View>

              <Text style={styles.helperText}>
                Un 15 % es un buen punto de partida. Puedes modificarlo
                posteriormente en Ajustes.
              </Text>
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.panel}>
            <SectionLabel>INDICADOR DE BATERÍA</SectionLabel>

            <View style={styles.metricInput}>
              <NeuInput
                value={bars}
                onChangeText={setBars}
                keyboardType="numeric"
              />
              <Text style={styles.metricUnit}>BARRAS</Text>
            </View>

            <View style={styles.batteryPreview}>
              <View style={styles.batteryHeader}>
                <Ionicons
                  name="battery-half-outline"
                  size={20}
                  color={ACCENT}
                />
                <Text style={styles.batteryCaption}>
                  REPRESENTACIÓN DEL INDICADOR
                </Text>
              </View>

              <View style={styles.batteryBars}>
                {Array.from({ length: 12 }, (_, index) => {
                  const count = Math.max(
                    0,
                    Math.min(12, Math.round(Number(bars) || 0)),
                  );

                  return (
                    <View
                      key={index}
                      style={[
                        styles.batteryBar,
                        index < count && styles.batteryBarActive,
                      ]}
                    />
                  );
                })}
              </View>

              <Text style={styles.helperText}>
                Introduce el número de barras que muestra tu vehículo. El valor
                se utilizará en la calibración.
              </Text>
            </View>
          </View>
        );

      case 4:
        return (
          <View style={styles.panel}>
            <SectionLabel>DETECCIÓN AUTOMÁTICA</SectionLabel>

            <View style={styles.switchCard}>
              <View style={styles.switchIcon}>
                <Ionicons
                  name="navigate-circle-outline"
                  size={25}
                  color={autoTrip ? ACCENT : "#AAB4BE"}
                />
              </View>

              <View style={styles.switchInfo}>
                <Text style={styles.switchTitle}>Detectar movimiento</Text>
                <Text style={styles.switchDescription}>
                  Recibir un aviso cuando parezca que comienzas un viaje.
                </Text>
              </View>

              <Switch
                value={autoTrip}
                onValueChange={setAutoTrip}
                trackColor={{
                  false: "#38434D",
                  true: "rgba(67,175,86,0.45)",
                }}
                thumbColor={autoTrip ? ACCENT : "#B8C0C7"}
              />
            </View>

            <View style={{ opacity: autoTrip ? 1 : 0.4 }}>
              <SectionLabel>CONDICIONES DE DETECCIÓN</SectionLabel>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>VELOCIDAD MÍNIMA</Text>

                <View style={styles.metricInput}>
                  <NeuInput
                    value={speed}
                    onChangeText={setSpeed}
                    keyboardType="numeric"
                    editable={autoTrip}
                  />
                  <Text style={styles.metricUnit}>KM/H</Text>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>DISTANCIA MÍNIMA</Text>

                <View style={styles.metricInput}>
                  <NeuInput
                    value={dist}
                    onChangeText={setDist}
                    keyboardType="numeric"
                    editable={autoTrip}
                  />
                  <Text style={styles.metricUnit}>M</Text>
                </View>
              </View>
            </View>

            <View style={styles.helperBox}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={ACCENT}
              />
              <Text style={styles.helperText}>
                La detección nunca inicia un viaje por sí sola. Requiere
                ubicación siempre activa y puede aumentar el consumo de batería.
              </Text>
            </View>
          </View>
        );

      case 5:
        return (
          <View style={styles.panel}>
            <SectionLabel>MÉTODO DE MEDICIÓN</SectionLabel>

            <ModeOption
              selected={measure === "gps"}
              icon="navigate-outline"
              title="Medición GPS"
              description="Registra automáticamente la distancia durante tus viajes."
              onPress={() => setMeasure("gps")}
            />

            <ModeOption
              selected={measure === "manual"}
              icon="create-outline"
              title="Medición manual"
              description="Introduce los kilómetros recorridos al terminar cada viaje."
              onPress={() => setMeasure("manual")}
            />

            <View style={styles.helperBox}>
              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={ACCENT}
              />
              <Text style={styles.helperText}>
                El modo manual no utiliza GPS ni necesita permisos de ubicación
                para medir la distancia.
              </Text>
            </View>
          </View>
        );

      case 6:
        return (
          <View style={styles.panel}>
            <SectionLabel>INTERVALO DEL RECORDATORIO</SectionLabel>

            <View style={styles.metricInput}>
              <NeuInput
                value={idle}
                onChangeText={setIdle}
                keyboardType="numeric"
              />
              <Text style={styles.metricUnit}>DÍAS</Text>
            </View>

            <View style={styles.reminderPreview}>
              <View style={styles.reminderIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={25}
                  color={ACCENT}
                />
              </View>

              <View style={styles.reminderContent}>
                <Text style={styles.reminderTitle}>Aviso de inactividad</Text>

                <Text style={styles.reminderDescription}>
                  {Number(idle) > 0
                    ? `Recibirás un recordatorio después de ${idle} días sin utilizar tu bicimoto.`
                    : "Los recordatorios de inactividad estarán desactivados."}
                </Text>
              </View>
            </View>

            <Text style={styles.helperText}>
              Escribe 0 para desactivar esta función.
            </Text>
          </View>
        );

      case 7:
        return (
          <View style={styles.vehicleIntro}>
            <View style={styles.vehicleBanner}>
              <View style={styles.vehicleIcon}>
                <Ionicons name="bicycle-outline" size={30} color={ACCENT} />
              </View>

              <View style={styles.vehicleBannerText}>
                <Text style={styles.vehicleBannerTitle}>
                  Perfil del vehículo
                </Text>
                <Text style={styles.vehicleBannerDescription}>
                  Datos para personalizar las estimaciones de autonomía.
                </Text>
              </View>
            </View>

            <VehicleForm value={vehicle} onChange={setVehicle} />

            <Text style={styles.vehicleNote}>
              Puedes omitir estos datos y completarlos más adelante desde
              Ajustes.
            </Text>
          </View>
        );

      default:
        return (
          <View style={styles.panel}>
            <SectionLabel>ESTADO DE PERMISOS</SectionLabel>

            <StatusRow
              icon="location-outline"
              label="Ubicación"
              value={perm.fg}
            />

            <StatusRow
              icon="navigate-outline"
              label="Segundo plano"
              value={perm.bg}
            />

            <StatusRow
              icon="notifications-outline"
              label="Notificaciones"
              value={perm.nt}
            />

            {measure === "gps" && (
              <View style={styles.permissionAction}>
                <Btn
                  label="Permitir ubicación"
                  kind="ghost"
                  onPress={async () => {
                    await Location.requestForegroundPermissionsAsync();
                    await Location.requestBackgroundPermissionsAsync();
                    setPerm(await permissionStatus());
                  }}
                />
              </View>
            )}

            <View style={styles.permissionAction}>
              <Btn
                label="Permitir notificaciones"
                kind="ghost"
                onPress={async () => {
                  await Notifications.requestPermissionsAsync();
                  setPerm(await permissionStatus());
                }}
              />
            </View>

            <View style={styles.helperBox}>
              <Ionicons name="lock-closed-outline" size={19} color={ACCENT} />

              <Text style={styles.helperText}>
                {measure === "manual"
                  ? "Elegiste la medición manual. No necesitas GPS para registrar distancias. Concede permisos únicamente si quieres utilizar otras funciones que los requieran."
                  : "La ubicación permite registrar kilómetros recorridos. Para continuar midiendo con la pantalla apagada, Android puede requerir acceso a la ubicación en segundo plano."}
              </Text>
            </View>

            {autoTrip && (
              <View style={styles.warningBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color="#E9B85B"
                />

                <Text style={styles.warningText}>
                  Activaste la detección automática. Necesitarás conceder los
                  permisos de ubicación correspondientes para utilizarla.
                </Text>
              </View>
            )}
          </View>
        );
    }
  };

  const current = STEP_INFO[step];

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + space.sm,
          },
        ]}>
        {/* CABECERA */}

        <View style={styles.topBar}>
          <View style={styles.brandMark}>
            <View style={styles.brandDot} />
            <Text style={styles.brandName}>
              Evo<Text style={styles.brandAccent}>Range</Text>
            </Text>
          </View>

          <Pressable
            onPress={() => finish(true)}
            disabled={busy}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Omitir configuración"
            style={styles.skipButton}>
            <Text style={styles.skipText}>Omitir</Text>
            <Ionicons name="arrow-forward" size={14} color="#AAB4BE" />
          </Pressable>
        </View>

        {/* PROGRESO */}

        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressCaption}>CONFIGURACIÓN INICIAL</Text>

            <Text style={styles.progressCount}>
              {String(step + 1).padStart(2, "0")}
              <Text style={styles.progressTotal}>
                {" "}
                / {String(STEPS).padStart(2, "0")}
              </Text>
            </Text>
          </View>

          <View style={styles.progressTrack}>
            {Array.from({ length: STEPS }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.progressSegment,
                  index <= step && styles.progressSegmentActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* CONTENIDO */}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Animated.View
            style={{
              opacity: anim,
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            }}>
            <View style={styles.heading}>
              <Text style={styles.eyebrow}>{current.eyebrow}</Text>

              <Text style={styles.headingTitle}>{current.title}</Text>

              <Text style={styles.headingDescription}>
                {current.description}
              </Text>
            </View>

            {renderStepContent()}
          </Animated.View>
        </ScrollView>

        {/* NAVEGACIÓN INFERIOR */}

        <View
          style={[
            styles.footer,
            {
              paddingBottom: insets.bottom + space.sm,
            },
          ]}>
          {step > 0 && (
            <Pressable
              onPress={back}
              disabled={busy}
              style={styles.backButton}
              accessibilityRole="button">
              <Ionicons name="chevron-back" size={19} color="#FFFFFF" />

              <Text style={styles.backText}>Atrás</Text>
            </Pressable>
          )}

          <View style={styles.footerAction}>
            <Btn
              label={
                busy
                  ? "Guardando..."
                  : step === STEPS - 1
                    ? "Finalizar configuración"
                    : "Continuar"
              }
              onPress={step === STEPS - 1 ? () => finish(false) : next}
            />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// --------------------------------------------------
// ESTILOS
// --------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },

  root: {
    flex: 1,
    paddingHorizontal: space.md,
  },

  // Cabecera

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },

  brandMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ACCENT,
  },

  brandName: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.6,
  },

  brandAccent: {
    color: ACCENT,
  },

  skipButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "rgba(255,255,255,0.035)",
  },

  skipText: {
    color: "#AAB4BE",
    fontSize: 12,
    fontWeight: "700",
  },

  // Progreso

  progressSection: {
    marginTop: 12,
    marginBottom: 25,
  },

  progressLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 11,
  },

  progressCaption: {
    color: "rgba(255,255,255,0.43)",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.8,
  },

  progressCount: {
    color: ACCENT,
    fontSize: 11,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  progressTotal: {
    color: "rgba(255,255,255,0.40)",
    fontWeight: "600",
  },

  progressTrack: {
    flexDirection: "row",
    gap: 5,
    height: 4,
  },

  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.10)",
  },

  progressSegmentActive: {
    backgroundColor: ACCENT,
  },

  // Contenido

  scroll: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 22,
  },

  heading: {
    marginBottom: 25,
  },

  eyebrow: {
    color: ACCENT,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2.2,
    marginBottom: 12,
  },

  headingTitle: {
    color: "#FFFFFF",
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "900",
    letterSpacing: -1.1,
    marginBottom: 12,
  },

  headingDescription: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 13,
    lineHeight: 21,
    maxWidth: 390,
  },

  // Paneles

  panel: {
    backgroundColor: "rgba(255,255,255,0.035)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.085)",
    borderRadius: 18,
    padding: 17,
    gap: 15,
  },

  sectionLabel: {
    color: "rgba(255,255,255,0.43)",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.6,
    marginBottom: 2,
  },

  // Bienvenida

  welcomePanel: {
    alignItems: "center",
    paddingTop: 5,
    paddingBottom: 18,
  },

  welcomeGraphic: {
    width: 190,
    height: 190,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },

  welcomeCircleOuter: {
    position: "absolute",
    width: 184,
    height: 184,
    borderRadius: 92,
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.18)",
  },

  welcomeCircleInner: {
    position: "absolute",
    width: 145,
    height: 145,
    borderRadius: 73,
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.25)",
    backgroundColor: "rgba(67,175,86,0.045)",
  },

  welcomeIcon: {
    width: 102,
    height: 102,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(67,175,86,0.10)",
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.30)",
  },

  welcomeSignal: {
    position: "absolute",
    right: 27,
    top: 28,
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: NAVY,
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.35)",
  },

  welcomeFeatures: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 17,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },

  featureItem: {
    alignItems: "center",
    gap: 8,
    flex: 1,
  },

  featureText: {
    color: "rgba(255,255,255,0.70)",
    fontSize: 10,
    fontWeight: "700",
  },

  welcomeNote: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 19,
    maxWidth: 290,
  },

  // Campos numéricos

  metricInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  metricUnit: {
    minWidth: 55,
    color: ACCENT,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },

  helperBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(67,175,86,0.07)",
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.14)",
  },

  helperText: {
    flex: 1,
    color: "rgba(255,255,255,0.60)",
    fontSize: 11,
    lineHeight: 17,
  },

  // Reserva

  reservePreview: {
    padding: 13,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.035)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    gap: 12,
  },

  reserveHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  reserveTitle: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 11,
    fontWeight: "700",
  },

  reserveValue: {
    color: ACCENT,
    fontSize: 16,
    fontWeight: "900",
  },

  reserveTrack: {
    height: 6,
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.10)",
  },

  reserveFill: {
    height: "100%",
    backgroundColor: ACCENT,
    borderRadius: 6,
  },

  // Batería

  batteryPreview: {
    padding: 13,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.035)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    gap: 13,
  },

  batteryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  batteryCaption: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },

  batteryBars: {
    flexDirection: "row",
    gap: 5,
  },

  batteryBar: {
    flex: 1,
    height: 24,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.10)",
  },

  batteryBarActive: {
    backgroundColor: ACCENT,
  },

  // Detección

  switchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 13,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.045)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },

  switchIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(67,175,86,0.09)",
    alignItems: "center",
    justifyContent: "center",
  },

  switchInfo: {
    flex: 1,
    gap: 4,
  },

  switchTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  switchDescription: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 10,
    lineHeight: 15,
  },

  fieldGroup: {
    gap: 8,
    marginTop: 5,
  },

  fieldLabel: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  // Selección GPS / Manual

  modeOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.035)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },

  modeOptionSelected: {
    backgroundColor: "rgba(67,175,86,0.075)",
    borderColor: "rgba(67,175,86,0.55)",
  },

  modeIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  modeIconSelected: {
    backgroundColor: "rgba(67,175,86,0.12)",
  },

  modeContent: {
    flex: 1,
    gap: 5,
  },

  modeTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  modeDescription: {
    color: "rgba(255,255,255,0.49)",
    fontSize: 10,
    lineHeight: 15,
  },

  radioOuter: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.32)",
    alignItems: "center",
    justifyContent: "center",
  },

  radioOuterSelected: {
    borderColor: ACCENT,
  },

  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: ACCENT,
  },

  // Recordatorio

  reminderPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.035)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },

  reminderIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(67,175,86,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  reminderContent: {
    flex: 1,
    gap: 5,
  },

  reminderTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  reminderDescription: {
    color: "rgba(255,255,255,0.52)",
    fontSize: 10,
    lineHeight: 16,
  },

  // Vehículo

  vehicleIntro: {
    gap: 15,
  },

  vehicleBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "rgba(67,175,86,0.07)",
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.18)",
  },

  vehicleIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(67,175,86,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  vehicleBannerText: {
    flex: 1,
    gap: 5,
  },

  vehicleBannerTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },

  vehicleBannerDescription: {
    color: "rgba(255,255,255,0.52)",
    fontSize: 10,
    lineHeight: 15,
  },

  vehicleNote: {
    color: "rgba(255,255,255,0.42)",
    fontSize: 10,
    lineHeight: 16,
    textAlign: "center",
    paddingHorizontal: 12,
  },

  // Permisos

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
  },

  statusIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.055)",
  },

  statusInfo: {
    flex: 1,
    gap: 4,
  },

  statusTitle: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },

  statusDescription: {
    color: "rgba(255,255,255,0.40)",
    fontSize: 9,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusGranted: {
    backgroundColor: "rgba(67,175,86,0.10)",
  },

  statusPending: {
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusValue: {
    fontSize: 9,
    fontWeight: "800",
  },

  permissionAction: {
    marginTop: 2,
  },

  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(233,184,91,0.08)",
    borderWidth: 1,
    borderColor: "rgba(233,184,91,0.18)",
  },

  warningText: {
    flex: 1,
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    lineHeight: 16,
  },

  // Pie

  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.09)",
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minWidth: 82,
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.035)",
  },

  backText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  footerAction: {
    flex: 1,
  },
});
