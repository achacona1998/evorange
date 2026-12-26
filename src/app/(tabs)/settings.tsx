import React, { useEffect, useState } from "react";
import {
  ScrollView,
  View,
  Text,
  Pressable,
  KeyboardAvoidingView,
  Linking,
  StyleSheet,
  Animated,
  Easing,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { Btn, Chip, Label, Muted, NeuInput, SwitchRow } from "@/ui/components";
import { VehicleForm, type VehicleFormValue } from "@/ui/VehicleForm";
import { colors, space } from "@/ui/theme";
import { formatDate } from "@/ui/format";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { useSettings, useRefresh, useBattery } from "@/state/queries";

import {
  saveSetting,
  deriveWeightPresets,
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
import { TabHeader } from "@/ui/TabNavigation";

import Logof from "../../../assets/Logo.svg";

// Documentos legales.
const PRIVACY_URL = "https://achacona1998.github.io/evorange/privacidad.html";

const TERMS_URL = "https://achacona1998.github.io/evorange/terminos.html";

// --------------------------------------------------
// TIPOS
// --------------------------------------------------

type SettingsSectionProps = {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  danger?: boolean;
};

// --------------------------------------------------
// ACORDEÓN
// --------------------------------------------------

function SettingsSection({
  title,
  description,
  icon,
  expanded,
  onToggle,
  children,
  danger = false,
}: SettingsSectionProps) {
  const [progress] = useState(() => new Animated.Value(expanded ? 1 : 0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: expanded ? 1 : 0,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    animation.start();

    return () => animation.stop();
  }, [expanded, progress]);

  const contentHeight = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1800],
  });

  const rotation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={[st.section, danger && st.dangerSection]}>
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => [
          st.sectionHeader,
          pressed && st.sectionHeaderPressed,
        ]}
        accessibilityRole="button"
        accessibilityState={{ expanded }}>
        <View style={[st.sectionIcon, danger && st.dangerIcon]}>
          <Ionicons
            name={icon}
            size={20}
            color={danger ? colors.crit : colors.accent}
          />
        </View>

        <View style={st.sectionHeading}>
          <Text style={[st.sectionTitle, danger && st.dangerTitle]}>
            {title}
          </Text>

          <Text style={st.sectionDescription}>{description}</Text>
        </View>

        <Animated.View
          style={{
            transform: [{ rotate: rotation }],
          }}>
          <Ionicons name="chevron-down" size={17} color={colors.muted} />
        </Animated.View>
      </Pressable>

      <Animated.View
        pointerEvents={expanded ? "auto" : "none"}
        style={{
          maxHeight: contentHeight,
          opacity: progress,
          overflow: "hidden",
        }}>
        <View style={st.sectionContent}>{children}</View>
      </Animated.View>
    </View>
  );
}

// --------------------------------------------------
// CAMPO DE AJUSTE
// --------------------------------------------------

function SettingField({
  label,
  children,
  hint,
  disabled = false,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <View style={st.field}>
      <Label dim={disabled}>{label}</Label>

      {children}

      {hint ? <Muted>{hint}</Muted> : null}
    </View>
  );
}

// --------------------------------------------------
// PANTALLA SETTINGS
// --------------------------------------------------

export default function Settings() {
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const bat = useBattery();

  const { show } = useSnackbar();
  const dlg = useDialog();

  // -----------------------------------------------
  // ESTADOS
  // -----------------------------------------------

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

  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const [synced, setSynced] = useState<typeof set>(undefined);

  // -----------------------------------------------
  // SINCRONIZAR AJUSTES
  // -----------------------------------------------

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
      riderKg: set.riderKg,
      paxKg: set.paxKg,
      batteryVoltage: set.batteryVoltage,
      batteryAh: set.batteryAh,
      motorW: set.motorW,
      topSpeedKmh: set.topSpeedKmh,
      gears: set.gears,
    });
  }

  // -----------------------------------------------
  // ACORDEONES
  // -----------------------------------------------

  const toggleSection = (section: string) => {
    setExpandedSection((current) => (current === section ? null : section));
  };

  // -----------------------------------------------
  // CAMBIOS PENDIENTES
  // -----------------------------------------------

  const parsedRange = Number(range.replace(",", "."));
  const parsedReserve = Number(reserve.replace(",", "."));

  const parsedOdo = Math.max(0, Number(odo.replace(",", ".")) || 0);

  const hasChanges =
    !!set &&
    (parsedRange !== set.rangeKm ||
      parsedReserve / 100 !== set.reserve ||
      Math.max(1, Math.min(12, Math.round(Number(batBars) || 4))) !==
        set.batteryBars ||
      Math.max(0, Math.floor(Number(idle) || 0)) !== set.idleDays ||
      autoTrip !== set.autoTrip ||
      Math.max(1, Number(autoSpeed) || 6) !== set.autoStartSpeedKmh ||
      Math.max(10, Number(autoDist) || 150) !== set.autoStartDistanceM ||
      Math.max(1, Number(autoStop) || 5) !== set.autoStopMinutes ||
      measure !== set.measureMode ||
      parsedOdo !== set.odometerKm ||
      vehicle.riderKg !== set.riderKg ||
      vehicle.paxKg !== set.paxKg ||
      vehicle.batteryVoltage !== set.batteryVoltage ||
      vehicle.batteryAh !== set.batteryAh ||
      vehicle.motorW !== set.motorW ||
      vehicle.topSpeedKmh !== set.topSpeedKmh ||
      JSON.stringify(vehicle.gears) !== JSON.stringify(set.gears));

  const usableRange =
    Number.isFinite(parsedRange) &&
    parsedRange > 0 &&
    Number.isFinite(parsedReserve) &&
    parsedReserve >= 0
      ? parsedRange * (1 - parsedReserve / 100)
      : null;

  // -----------------------------------------------
  // GUARDAR AJUSTES
  // -----------------------------------------------

  const save = async () => {
    const rv = Number(range.replace(",", "."));

    if (!isFinite(rv) || rv <= 0) {
      return dlg.alert(
        "Autonomía inválida",
        "Escribe un número mayor que 0 en «Autonomía inicial».",
      );
    }

    const rsv = Number(reserve.replace(",", "."));

    if (!isFinite(rsv) || rsv < 0 || rsv > 50) {
      return dlg.alert(
        "Reserva inválida",
        "La reserva de seguridad debe estar entre 0 y 50 %.",
      );
    }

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

    const odoVal = Math.max(0, Number(odo.replace(",", ".")) || 0);

    await saveSetting("odometerKm", odoVal);

    if (set && odoVal !== set.odometerKm) {
      await saveSetting("odometerAt", Date.now());
    }

    await saveSetting("riderKg", vehicle.riderKg);
    await saveSetting("paxKg", vehicle.paxKg);
    await saveSetting("batteryVoltage", vehicle.batteryVoltage);
    await saveSetting("batteryAh", vehicle.batteryAh);
    await saveSetting("motorW", vehicle.motorW);
    await saveSetting("topSpeedKmh", vehicle.topSpeedKmh);
    await saveSetting("gears", vehicle.gears);

    if (set) {
      const gi = Math.min(set.selectedGear, vehicle.gears.length - 1);

      if (gi !== set.selectedGear) {
        await saveSetting("selectedGear", Math.max(0, gi));
      }

      const presets = deriveWeightPresets(vehicle);

      const ref = {
        speedKmh: vehicle.gears[Math.max(0, gi)]?.speedKmh || 25,

        weightKg: presets[set.selectedWeight]?.kg || 75,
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

    if (measure === "manual" && (await getActiveTrip())) {
      await endTrip();
      await stopTracking();
    }

    if (autoTrip) {
      try {
        await enableWatch();
      } catch (e) {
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

    show({
      message: "Ajustes guardados",
    });
  };

  // -----------------------------------------------
  // IMPORTAR RESPALDO
  // -----------------------------------------------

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

  // -----------------------------------------------
  // RESTABLECER APP
  // -----------------------------------------------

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

            show({
              message: "App restablecida",
            });

            router.replace("/onboarding");
          },
        }),
    });

  // -----------------------------------------------
  // AVISOS SILENCIADOS
  // -----------------------------------------------

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);

    return () => clearInterval(id);
  }, []);

  const mutedUntil = set?.motionMutedUntil ?? null;
  const muted = mutedUntil != null && now < mutedUntil;

  const fmtTime = (ts: number) => {
    const date = new Date(ts);

    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");

    return `${hh}:${mm}`;
  };

  // -----------------------------------------------
  // RENDER
  // -----------------------------------------------

  return (
    <KeyboardAvoidingView style={st.root} behavior="padding">
      <View style={st.headerSection}>
        <TabHeader title="SETTINGS" />
      </View>

      <ScrollView
        style={st.scroll}
        contentContainerStyle={st.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {/* RESUMEN PRINCIPAL */}

        <View style={st.summary}>
          <View style={st.summaryTop}>
            <View style={st.summaryBrand}>
              <Text style={st.summaryEyebrow}>CONFIGURACIÓN DEL VEHÍCULO</Text>

              <Text style={st.summaryTitle}>Tu EvoRange</Text>
            </View>

            <View style={st.summaryLogo}>
              <Logof width={76} height={76} />
            </View>
          </View>

          <View style={st.summaryMetrics}>
            <View style={st.summaryMetric}>
              <Text style={st.metricLabel}>AUTONOMÍA INICIAL</Text>

              <View style={st.metricValueRow}>
                <Text style={st.metricValue}>
                  {Number.isFinite(parsedRange) && parsedRange > 0
                    ? parsedRange.toFixed(1)
                    : "--"}
                </Text>

                <Text style={st.metricUnit}>km</Text>
              </View>
            </View>

            <View style={st.metricDivider} />

            <View style={st.summaryMetric}>
              <Text style={st.metricLabel}>AUTONOMÍA ÚTIL</Text>

              <View style={st.metricValueRow}>
                <Text style={[st.metricValue, st.metricAccent]}>
                  {usableRange != null ? usableRange.toFixed(1) : "--"}
                </Text>

                <Text style={st.metricUnit}>km</Text>
              </View>
            </View>
          </View>

          <View style={st.summaryBottom}>
            <Text style={st.summaryBottomText}>
              RESERVA DE SEGURIDAD · {parsedReserve || 0}%
            </Text>

            <Text style={st.summaryBottomText}>
              {autoTrip ? "DETECCIÓN ACTIVA" : "DETECCIÓN DESACTIVADA"}
            </Text>
          </View>
        </View>

        {/* SECCIONES */}

        <View style={st.sectionList}>
          <SettingsSection
            title="Autonomía y batería"
            description="Rango, reserva y avisos de inactividad"
            icon="battery-full-outline"
            expanded={expandedSection === "autonomy"}
            onToggle={() => toggleSection("autonomy")}>
            <SettingField label="Autonomía inicial (km)">
              <NeuInput
                value={range}
                onChangeText={setRange}
                keyboardType="numeric"
              />
            </SettingField>

            <SettingField label="Reserva de seguridad (%)">
              <NeuInput
                value={reserve}
                onChangeText={setReserve}
                keyboardType="numeric"
              />

              <Muted>
                Margen que no cuentas para evitar quedarte sin batería. La
                autonomía útil es la autonomía inicial × (1 − reserva).
              </Muted>
            </SettingField>

            <SettingField label="Barras de batería (tablero)">
              <NeuInput
                value={batBars}
                onChangeText={setBatBars}
                keyboardType="numeric"
              />
            </SettingField>

            <SettingField label="Aviso de inactividad (días)">
              <NeuInput
                value={idle}
                onChangeText={setIdle}
                keyboardType="numeric"
              />

              <Muted>
                Usa 0 para desactivar el aviso. La calibración ayudará a ajustar
                la autonomía con el uso.
              </Muted>
            </SettingField>
          </SettingsSection>

          <SettingsSection
            title="Detección automática"
            description="Inicio y cierre asistido de viajes"
            icon="navigate-outline"
            expanded={expandedSection === "detection"}
            onToggle={() => toggleSection("detection")}>
            <SwitchRow
              label="Detección automática de viaje"
              value={autoTrip}
              onValueChange={setAutoTrip}
            />

            <Muted>
              Detecta movimiento y te avisa con una notificación para que
              decidas iniciar el viaje. Nunca lo inicia automáticamente. Cierra
              el viaje tras detectar inactividad. Consume más batería porque
              requiere ubicación siempre activa.
            </Muted>

            <SettingField
              label="Velocidad para avisar (km/h)"
              disabled={!autoTrip}>
              <NeuInput
                value={autoSpeed}
                onChangeText={setAutoSpeed}
                keyboardType="numeric"
                editable={autoTrip}
              />
            </SettingField>

            <SettingField
              label="Distancia para avisar (m)"
              disabled={!autoTrip}>
              <NeuInput
                value={autoDist}
                onChangeText={setAutoDist}
                keyboardType="numeric"
                editable={autoTrip}
              />
            </SettingField>

            <SettingField
              label="Minutos en reposo para cerrar"
              disabled={!autoTrip}>
              <NeuInput
                value={autoStop}
                onChangeText={setAutoStop}
                keyboardType="numeric"
                editable={autoTrip}
              />
            </SettingField>

            <Muted>Estos valores se aplican al guardar los ajustes.</Muted>

            <View style={st.actionArea}>
              {muted ? (
                <>
                  <View style={st.notice}>
                    <Ionicons
                      name="notifications-off-outline"
                      size={16}
                      color={colors.warn}
                    />

                    <Text style={st.noticeText}>
                      Avisos silenciados hasta las {fmtTime(mutedUntil ?? 0)}.
                    </Text>
                  </View>

                  <Btn
                    label="Reactivar avisos"
                    kind="ghost"
                    onPress={async () => {
                      await saveSetting("motionMutedUntil", null);

                      refresh();

                      show({
                        message: "Avisos reactivados",
                      });
                    }}
                  />
                </>
              ) : (
                <Btn
                  label="Silenciar avisos durante 8 h"
                  kind="ghost"
                  onPress={async () => {
                    await saveSetting(
                      "motionMutedUntil",
                      Date.now() + 8 * 3600_000,
                    );

                    refresh();

                    show({
                      message: "Avisos silenciados 8 h",
                    });
                  }}
                />
              )}
            </View>
          </SettingsSection>

          <SettingsSection
            title="Medición y odómetro"
            description="Método de distancia y kilometraje total"
            icon="speedometer-outline"
            expanded={expandedSection === "measurement"}
            onToggle={() => toggleSection("measurement")}>
            <Muted>
              GPS mide la distancia automáticamente mediante la ubicación.
              Manual permite escribir los kilómetros al terminar cada viaje, sin
              utilizar GPS ni solicitar permisos de ubicación.
            </Muted>

            <View style={st.choiceRow}>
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

            <View style={st.innerDivider} />

            <SettingField label="Kilómetros totales de la moto (km)">
              <NeuInput
                value={odo}
                onChangeText={setOdo}
                keyboardType="numeric"
                placeholder="p. ej. 12500"
              />

              <Muted>
                Es el kilometraje real que marca el cuentakilómetros. Déjalo en
                blanco si no lo conoces. Al actualizarlo se guarda la fecha para
                compararlo con los kilómetros registrados por la app.
              </Muted>
            </SettingField>

            {set?.odometerAt ? (
              <View style={st.lastUpdate}>
                <Text style={st.lastUpdateLabel}>ÚLTIMA ACTUALIZACIÓN</Text>

                <Text style={st.lastUpdateValue}>
                  {formatDate(set.odometerAt)}
                </Text>
              </View>
            ) : null}
          </SettingsSection>

          <SettingsSection
            title="Batería y BMS"
            description="Conexión y lectura de batería"
            icon="flash-outline"
            expanded={expandedSection === "battery"}
            onToggle={() => toggleSection("battery")}>
            <View style={st.statusRow}>
              <View
                style={[
                  st.statusIndicator,
                  bat.enabled && st.statusIndicatorActive,
                ]}
              />

              <View style={st.statusInfo}>
                <Text style={st.statusTitle}>
                  {bat.enabled
                    ? bat.deviceName
                      ? "Batería vinculada"
                      : "BMS activado"
                    : bat.deviceId
                      ? "BMS desactivado"
                      : "Lectura Bluetooth desactivada"}
                </Text>

                <Text style={st.statusDescription}>
                  {bat.enabled
                    ? bat.deviceName
                      ? bat.deviceName
                      : "Sin dispositivo vinculado."
                    : bat.deviceId
                      ? "Hay un dispositivo configurado."
                      : "No hay conexión Bluetooth activa."}
                </Text>
              </View>
            </View>

            <Btn
              label="Gestionar batería (BMS)"
              kind="ghost"
              onPress={() => router.push("/bms")}
            />
          </SettingsSection>

          <SettingsSection
            title="Ficha del vehículo"
            description="Motor, batería, peso y marchas"
            icon="bicycle-outline"
            expanded={expandedSection === "vehicle"}
            onToggle={() => toggleSection("vehicle")}>
            <Muted>
              Configura las características físicas y técnicas utilizadas para
              calcular la autonomía estimada.
            </Muted>

            <VehicleForm value={vehicle} onChange={setVehicle} />
          </SettingsSection>

          <SettingsSection
            title="Datos y respaldo"
            description="Exportar, importar y proteger tus registros"
            icon="cloud-download-outline"
            expanded={expandedSection === "data"}
            onToggle={() => toggleSection("data")}>
            <Text style={st.groupDescription}>
              Exporta tus registros o crea una copia de seguridad de la
              información almacenada en EvoRange.
            </Text>

            <View style={st.actionList}>
              <Btn
                label="Exportar viajes a CSV"
                kind="ghost"
                onPress={exportCsv}
              />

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
            </View>
          </SettingsSection>

          <SettingsSection
            title="Sistema y acerca de"
            description="Permisos, ayuda e información legal"
            icon="settings-outline"
            expanded={expandedSection === "system"}
            onToggle={() => toggleSection("system")}>
            <View style={st.actionList}>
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
            </View>

            <View style={st.innerDivider} />

            <View style={st.aboutInfo}>
              <Text style={st.appName}>EvoRange</Text>

              <Text style={st.appVersion}>VERSIÓN 1.0.0 · ACHADEV</Text>
            </View>

            <View style={st.actionList}>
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
            </View>
          </SettingsSection>

          <SettingsSection
            title="Zona peligrosa"
            description="Restablecimiento completo de la aplicación"
            icon="warning-outline"
            danger
            expanded={expandedSection === "danger"}
            onToggle={() => toggleSection("danger")}>
            <Muted>
              Borra todos los datos de la aplicación: viajes, cargas,
              calibraciones, mantenimiento y ajustes. Esta operación no se puede
              deshacer.
            </Muted>

            <Btn label="Restablecer aplicación" kind="danger" onPress={reset} />
          </SettingsSection>
        </View>

        <View style={st.bottomNote}>
          <Text style={st.bottomNoteText}>EVORANGE · CONTROL DE AUTONOMÍA</Text>
        </View>
      </ScrollView>

      {/* GUARDADO FIJO */}

      <View style={st.footer}>
        <View style={st.footerStatus}>
          <View
            style={[st.footerIndicator, hasChanges && st.footerIndicatorActive]}
          />

          <Text
            style={[st.footerStatusText, hasChanges && st.footerStatusPending]}>
            {hasChanges ? "CAMBIOS PENDIENTES" : "TODO ACTUALIZADO"}
          </Text>
        </View>

        <Btn label="Guardar ajustes" onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}

// --------------------------------------------------
// ESTILOS
// --------------------------------------------------

const st = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },

  headerSection: {
    paddingTop: space.md + space.sm,
    marginBottom: space.xl + space.md + 5,
  },

  scroll: {
    flex: 1,
    backgroundColor: "transparent",
  },

  content: {
    paddingHorizontal: space.md,
    paddingBottom: space.xl,
  },

  // RESUMEN

  summary: {
    paddingTop: space.xs,
    paddingBottom: space.xl,
    marginBottom: space.sm,
    gap: space.lg,
  },

  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  summaryBrand: {
    flex: 1,
    gap: space.xs,
  },

  summaryLogo: {
    width: 90,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
  },

  summaryEyebrow: {
    color: colors.accent,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.7,
  },

  summaryTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: -0.5,
  },

  summaryMetrics: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
    paddingTop: space.xs,
  },

  summaryMetric: {
    flex: 1,
    gap: space.xs,
  },

  metricLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },

  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },

  metricValue: {
    color: colors.text,
    fontSize: 29,
    fontWeight: "900",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },

  metricAccent: {
    color: colors.accent,
  },

  metricUnit: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
  },

  metricDivider: {
    width: 1,
    height: 38,
    backgroundColor: colors.surfaceBorder,
  },

  summaryBottom: {
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: space.sm,
  },

  summaryBottomText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
  },

  // SECCIONES

  sectionList: {
    gap: 0,
  },

  section: {
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },

  sectionHeader: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },

  sectionHeaderPressed: {
    opacity: 0.72,
  },

  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  sectionHeading: {
    flex: 1,
    gap: 3,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
  },

  sectionDescription: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "500",
  },

  sectionContent: {
    paddingTop: space.lg,
    paddingLeft: 48,
    paddingBottom: space.sm,
    gap: space.lg,
  },

  dangerSection: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },

  dangerIcon: {
    backgroundColor: colors.surface,
  },

  dangerTitle: {
    color: colors.crit,
  },

  field: {
    gap: space.sm,
  },

  // CONTROLES

  choiceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },

  actionArea: {
    gap: space.md,
  },

  actionList: {
    gap: space.sm,
  },

  groupDescription: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
  },

  innerDivider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
  },

  // BMS

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },

  statusIndicator: {
    width: 9,
    height: 9,
    borderRadius: 10,
    backgroundColor: colors.disabled,
  },

  statusIndicatorActive: {
    backgroundColor: colors.ok,
  },

  statusInfo: {
    flex: 1,
    gap: 3,
  },

  statusTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
  },

  statusDescription: {
    color: colors.muted,
    fontSize: 10,
  },

  // AVISOS

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  noticeText: {
    color: colors.warn,
    fontSize: 10,
    fontWeight: "600",
    flex: 1,
  },

  // ODOMETRO

  lastUpdate: {
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    gap: space.xs,
  },

  lastUpdateLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.3,
  },

  lastUpdateValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },

  // ACERCA DE

  aboutInfo: {
    gap: 4,
  },

  appName: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  appVersion: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  // PIE

  bottomNote: {
    alignItems: "center",
    paddingVertical: space.xl,
  },

  bottomNoteText: {
    color: colors.disabled,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.8,
  },

  // FOOTER FIJO

  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },

  footerStatus: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: space.sm,
  },

  footerIndicator: {
    width: 6,
    height: 6,
    borderRadius: 6,
    backgroundColor: colors.ok,
  },

  footerIndicatorActive: {
    backgroundColor: colors.warn,
  },

  footerStatusText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  footerStatusPending: {
    color: colors.warn,
  },
});
