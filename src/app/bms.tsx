import React, { useState } from "react";
import {
  View,
  Text,
  Switch,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { Btn, Muted } from "@/ui/components";
import { useDialog } from "@/ui/Dialog";
import { useBattery, useRefresh } from "@/state/queries";
import { colors, space } from "@/ui/theme";
import { timeAgo } from "@/ui/format";
import { TabHeader } from "@/ui/TabNavigation";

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

// --------------------------------------------------
// INDICADOR DE ESTADO
// --------------------------------------------------

function StatusIndicator({
  active,
  warning = false,
}: {
  active: boolean;
  warning?: boolean;
}) {
  return (
    <View
      style={[
        st.statusIndicator,
        active && st.statusIndicatorActive,
        warning && st.statusIndicatorWarning,
      ]}>
      <View
        style={[
          st.statusIndicatorInner,
          active && st.statusIndicatorInnerActive,
          warning && st.statusIndicatorInnerWarning,
        ]}
      />
    </View>
  );
}

// --------------------------------------------------
// PANEL DE SECCIÓN
// --------------------------------------------------

function Section({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  children: React.ReactNode;
}) {
  return (
    <View style={st.section}>
      <View style={st.sectionHeader}>
        <View style={st.sectionIcon}>
          <Ionicons name={icon} size={17} color={colors.accent} />
        </View>

        <View style={st.sectionHeading}>
          <Text style={st.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={st.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
      </View>

      {children}
    </View>
  );
}

// --------------------------------------------------
// MÉTRICA
// --------------------------------------------------

function Metric({
  label,
  value,
  unit,
  icon,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}) {
  return (
    <View style={st.metric}>
      <View style={st.metricTop}>
        <Ionicons name={icon} size={15} color={colors.muted} />
        <Text style={st.metricLabel}>{label}</Text>
      </View>

      <View style={st.metricValueRow}>
        <Text style={st.metricValue}>{value}</Text>
        {unit ? <Text style={st.metricUnit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

// --------------------------------------------------
// PANTALLA BMS
// --------------------------------------------------

export default function Bms() {
  const insets = useSafeAreaInsets();

  const bat = useBattery();
  const refresh = useRefresh();
  const dlg = useDialog();

  const [devices, setDevices] = useState<BmsDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // -----------------------------------------------
  // ESTADO DE CONEXIÓN
  // -----------------------------------------------

  const connected = bat.enabled && !!bat.deviceId;

  const connectionTitle = connected
    ? "BATERÍA ACTIVA"
    : bat.deviceId
      ? "BATERÍA VINCULADA"
      : "SIN BATERÍA VINCULADA";

  const connectionDescription = scanning
    ? "Buscando dispositivos Bluetooth cercanos."
    : connected
      ? "El sistema puede consultar los datos del BMS."
      : bat.deviceId
        ? "El dispositivo está guardado, pero la lectura está desactivada."
        : "Vincula tu batería para consultar sus datos.";

  // -----------------------------------------------
  // BUSCAR DISPOSITIVOS
  // -----------------------------------------------

  const scan = async () => {
    if (scanning || busy) return;

    setError(null);
    setDevices([]);

    try {
      if (!(await requestBlePermissions())) {
        setError("Permisos de Bluetooth denegados.");
        return;
      }

      setScanning(true);

      const found = await scanDevices((device) => {
        setDevices((prev) =>
          prev.some((item) => item.id === device.id) ? prev : [...prev, device],
        );
      });

      setDevices(found);
    } catch (e) {
      setError(describeBleError(e));
    } finally {
      setScanning(false);
    }
  };

  // -----------------------------------------------
  // VINCULAR BATERÍA
  // -----------------------------------------------

  const link = async (device: BmsDevice) => {
    stopScan();
    setBusy(true);
    setScanning(false);
    setError(null);

    try {
      await linkBms(device.id, device.name);

      const reading = await readBasicInfo(device.id);

      await saveBattery(reading);
      await setBmsEnabled(true);

      dlg.alert("Batería vinculada", "SOC actual: " + reading.soc + "%");
    } catch (e) {
      // La vinculación se conserva aunque falle la primera lectura.
      setError(describeBleError(e));
    } finally {
      setBusy(false);
      refresh();
    }
  };

  // -----------------------------------------------
  // LEER BATERÍA
  // -----------------------------------------------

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

  // -----------------------------------------------
  // ACTIVAR / DESACTIVAR BMS
  // -----------------------------------------------

  const toggleEnabled = async (enabled: boolean) => {
    if (enabled && !bat.deviceId) {
      dlg.alert(
        "Sin batería vinculada",
        "Primero vincula tu BMS para activar la lectura.",
      );
      return;
    }

    await setBmsEnabled(enabled);
    refresh();
  };

  // -----------------------------------------------
  // DESVINCULAR
  // -----------------------------------------------

  const unlink = () =>
    dlg.confirm({
      title: "Desvincular batería",
      message: "¿Quieres olvidar la batería y su última lectura?",
      confirmLabel: "Desvincular",
      danger: true,
      onConfirm: async () => {
        stopScan();
        await clearBms();
        await setBmsEnabled(false);
        setDevices([]);
        setError(null);
        refresh();
      },
    });

  // -----------------------------------------------
  // FORMATO DE LECTURAS
  // -----------------------------------------------

  const reading = bat.last;

  const soc = reading?.soc ?? 0;

  const socColor =
    reading && soc <= 15
      ? colors.crit
      : reading && soc <= 30
        ? colors.warn
        : colors.accent;

  // -----------------------------------------------
  // RENDER
  // -----------------------------------------------

  return (
    <View style={st.root}>
      <View style={st.headerSection}>
        <TabHeader title="BATERÍA Y BMS" />
      </View>

      <ScrollView
        style={st.scroll}
        contentContainerStyle={[
          st.content,
          { paddingBottom: insets.bottom + space.xl },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {/* ESTADO PRINCIPAL */}

        <View style={st.connectionPanel}>
          <View style={st.connectionTop}>
            <View style={st.connectionIcon}>
              <Ionicons
                name="battery-charging"
                size={25}
                color={connected ? colors.accent : colors.muted}
              />
            </View>

            <View style={st.connectionBadge}>
              <StatusIndicator active={connected} warning={scanning} />
              <Text
                style={[
                  st.connectionBadgeText,
                  connected && st.connectionBadgeTextActive,
                ]}>
                {scanning
                  ? "ESCANEANDO"
                  : connected
                    ? "CONECTADO"
                    : bat.deviceId
                      ? "INACTIVO"
                      : "DESCONECTADO"}
              </Text>
            </View>
          </View>

          <Text style={st.eyebrow}>GESTIÓN DE BATERÍA</Text>

          <Text style={st.connectionTitle}>{connectionTitle}</Text>

          <Text style={st.connectionDescription}>{connectionDescription}</Text>

          <View style={st.connectionDivider} />

          <View style={st.deviceRow}>
            <View style={st.deviceInfo}>
              <Text style={st.deviceLabel}>DISPOSITIVO</Text>
              <Text style={st.deviceName} numberOfLines={1}>
                {bat.deviceId
                  ? (bat.deviceName ?? bat.deviceId)
                  : "Ningún dispositivo"}
              </Text>
            </View>

            <View style={st.deviceSwitch}>
              <Text style={st.deviceLabel}>LECTURA</Text>
              <Switch
                value={bat.enabled}
                onValueChange={toggleEnabled}
                trackColor={{
                  false: colors.surfaceBorder,
                  true: colors.accent,
                }}
                thumbColor={colors.text}
              />
            </View>
          </View>
        </View>

        {/* ACCIONES BLUETOOTH */}

        <Section
          title="Conexión Bluetooth"
          subtitle="Administración del dispositivo BMS"
          icon="bluetooth">
          <View style={st.actionButtons}>
            <Btn
              label={scanning ? "BUSCANDO..." : "BUSCAR DISPOSITIVOS"}
              kind="ghost"
              onPress={scan}
            />

            {bat.deviceId ? (
              <Btn label="DESVINCULAR BMS" kind="danger" onPress={unlink} />
            ) : null}
          </View>

          {scanning ? (
            <View style={st.scanningBox}>
              <ActivityIndicator color={colors.accent} size="small" />
              <Text style={st.scanningText}>Buscando baterías cercanas...</Text>
            </View>
          ) : null}

          {devices.length > 0 ? (
            <View style={st.devicesList}>
              <Text style={st.devicesTitle}>
                DISPOSITIVOS ENCONTRADOS · {devices.length}
              </Text>

              {devices.map((device, index) => (
                <Pressable
                  key={device.id}
                  onPress={() => link(device)}
                  disabled={busy}
                  style={({ pressed }) => [
                    st.deviceItem,
                    pressed && st.deviceItemPressed,
                  ]}>
                  <View style={st.deviceItemIcon}>
                    <Ionicons
                      name="hardware-chip-outline"
                      size={19}
                      color={colors.accent}
                    />
                  </View>

                  <View style={st.deviceItemInfo}>
                    <Text style={st.deviceItemName} numberOfLines={1}>
                      {device.name ?? "Dispositivo BMS"}
                    </Text>
                    <Text style={st.deviceItemId} numberOfLines={1}>
                      {device.id}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={colors.muted}
                  />
                </Pressable>
              ))}
            </View>
          ) : null}

          {!scanning && devices.length === 0 && error == null ? (
            <Text style={st.helperText}>
              Pulsa «Vincular batería» para buscar dispositivos Bluetooth
              cercanos.
            </Text>
          ) : null}
        </Section>

        {/* ERROR */}

        {error ? (
          <View style={st.errorPanel}>
            <Ionicons
              name="alert-circle-outline"
              size={19}
              color={colors.crit}
            />

            <View style={st.errorContent}>
              <Text style={st.errorTitle}>
                NO SE PUDO COMPLETAR LA OPERACIÓN
              </Text>
              <Text style={st.errorText}>{error}</Text>
            </View>
          </View>
        ) : null}

        {/* LECTURA DE BATERÍA */}

        <Section
          title="Estado de la batería"
          subtitle="Últimos datos recibidos del BMS"
          icon="analytics-outline">
          {busy ? (
            <View style={st.readingStatus}>
              <ActivityIndicator color={colors.accent} size="small" />
              <Text style={st.readingStatusText}>Consultando batería...</Text>
            </View>
          ) : null}

          {reading ? (
            <>
              <View style={st.socPanel}>
                <View style={st.socHeader}>
                  <Text style={st.socLabel}>ESTADO DE CARGA</Text>
                  <Ionicons name="flash" size={17} color={socColor} />
                </View>

                <View style={st.socValueRow}>
                  <Text style={[st.socValue, { color: socColor }]}>
                    {reading.soc}
                  </Text>
                  <Text style={st.socUnit}>%</Text>
                </View>

                <View style={st.socTrack}>
                  <View
                    style={[
                      st.socFill,
                      {
                        width: `${Math.max(0, Math.min(100, soc))}%`,
                        backgroundColor: socColor,
                      },
                    ]}
                  />
                </View>

                <Text style={st.socCaption}>
                  {soc <= 15
                    ? "Reserva crítica de energía"
                    : soc <= 30
                      ? "Nivel de batería bajo"
                      : "Nivel de carga registrado"}
                </Text>
              </View>

              <View style={st.metricsGrid}>
                <Metric
                  label="VOLTAJE"
                  value={(reading.voltageMv / 1000).toFixed(2)}
                  unit="V"
                  icon="flash-outline"
                />

                <Metric
                  label="CORRIENTE"
                  value={(reading.currentMa / 1000).toFixed(2)}
                  unit="A"
                  icon="pulse-outline"
                />

                <Metric
                  label="CAPACIDAD RESTANTE"
                  value={reading.remainingCapacityAh.toFixed(2)}
                  unit="Ah"
                  icon="battery-half-outline"
                />

                <Metric
                  label="CAPACIDAD NOMINAL"
                  value={reading.nominalCapacityAh.toFixed(2)}
                  unit="Ah"
                  icon="battery-full-outline"
                />

                <Metric
                  label="TEMPERATURA"
                  value={
                    reading.tempMaxC != null ? reading.tempMaxC.toFixed(1) : "—"
                  }
                  unit={reading.tempMaxC != null ? "°C" : undefined}
                  icon="thermometer-outline"
                />

                <Metric
                  label="CICLOS"
                  value={String(reading.cycles)}
                  icon="repeat-outline"
                />
              </View>

              <View style={st.readingFooter}>
                <View style={st.readingFooterLeft}>
                  <StatusIndicator active />
                  <Text style={st.readingFooterText}>ÚLTIMA LECTURA</Text>
                </View>

                <Text style={st.readingTime}>{timeAgo(reading.at)}</Text>
              </View>
            </>
          ) : (
            <View style={st.emptyReading}>
              <View style={st.emptyReadingIcon}>
                <Ionicons
                  name="battery-dead-outline"
                  size={27}
                  color={colors.muted}
                />
              </View>

              <Text style={st.emptyReadingTitle}>Sin datos de batería</Text>

              <Text style={st.emptyReadingText}>
                Vincula tu BMS y realiza una lectura para consultar el estado
                real de la batería.
              </Text>
            </View>
          )}

          {bat.deviceId ? (
            <View style={st.readButton}>
              <Btn
                label={busy ? "LEYENDO..." : "LEER DATOS"}
                onPress={readNow}
              />
            </View>
          ) : null}
        </Section>

        {/* INTEGRACIÓN CON AUTONOMÍA */}

        <Section
          title="Integración con autonomía"
          subtitle="Usar información real de la batería"
          icon="speedometer-outline">
          <View style={st.rangePanel}>
            <View style={st.rangeHeader}>
              <View style={st.rangeIcon}>
                <Ionicons name="analytics" size={20} color={colors.accent} />
              </View>

              <View style={st.rangeInfo}>
                <Text style={st.rangeTitle}>
                  Usar SOC real para la autonomía
                </Text>
                <Text style={st.rangeDescription}>
                  Sustituye las barras estimadas del tablero por el porcentaje
                  real informado por el BMS al calibrar.
                </Text>
              </View>

              <Switch
                value={bat.useForRange}
                onValueChange={async (value) => {
                  await setBmsUseForRange(value);
                  refresh();
                }}
                trackColor={{
                  false: colors.surfaceBorder,
                  true: colors.accent,
                }}
                thumbColor={colors.text}
              />
            </View>

            <View style={st.rangeDivider} />

            <View style={st.rangeStatus}>
              <StatusIndicator active={bat.useForRange} />

              <Text style={st.rangeStatusText}>
                {bat.useForRange
                  ? "Integración con autonomía activada"
                  : "Se utilizan las barras del tablero"}
              </Text>
            </View>
          </View>
        </Section>

        <View style={st.bottomNote}>
          <Text style={st.bottomNoteText}>
            EVORANGE · SISTEMA DE GESTIÓN DE BATERÍA
          </Text>
        </View>
      </ScrollView>
    </View>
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
    paddingTop: space.xs,
    gap: space.lg,
  },

  // CONEXIÓN

  connectionPanel: {
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 17,
    backgroundColor: colors.surface,
    gap: space.md,
  },

  connectionTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  connectionIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },

  connectionBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.background,
  },

  connectionBadgeText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },

  connectionBadgeTextActive: {
    color: colors.accent,
  },

  eyebrow: {
    color: colors.accent,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.6,
  },

  connectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: 0.2,
  },

  connectionDescription: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
  },

  connectionDivider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
  },

  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },

  deviceInfo: {
    flex: 1,
    gap: 5,
  },

  deviceLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },

  deviceName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
  },

  deviceSwitch: {
    alignItems: "center",
    gap: 2,
  },

  // SECCIONES

  section: {
    gap: space.md,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },

  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
    fontWeight: "900",
    letterSpacing: 0.2,
  },

  sectionSubtitle: {
    color: colors.muted,
    fontSize: 9,
  },

  actionButtons: {
    gap: space.sm,
  },

  helperText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 16,
  },

  // ESCANEO

  scanningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    padding: space.md,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },

  scanningText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
  },

  devicesList: {
    gap: space.sm,
  },

  devicesTitle: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.2,
  },

  deviceItem: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.sm,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },

  deviceItemPressed: {
    opacity: 0.65,
  },

  deviceItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  deviceItemInfo: {
    flex: 1,
    gap: 4,
  },

  deviceItemName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },

  deviceItemId: {
    color: colors.muted,
    fontSize: 8,
  },

  // ERROR

  errorPanel: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.crit,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },

  errorContent: {
    flex: 1,
    gap: 5,
  },

  errorTitle: {
    color: colors.crit,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  errorText: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 16,
  },

  // LECTURAS

  readingStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  readingStatusText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
  },

  socPanel: {
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 15,
    backgroundColor: colors.surface,
    gap: space.sm,
  },

  socHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  socLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.3,
  },

  socValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },

  socValue: {
    fontSize: 57,
    fontWeight: "900",
    letterSpacing: -2,
    fontVariant: ["tabular-nums"],
  },

  socUnit: {
    color: colors.muted,
    fontSize: 20,
    fontWeight: "800",
  },

  socTrack: {
    height: 7,
    overflow: "hidden",
    borderRadius: 8,
    backgroundColor: colors.background,
  },

  socFill: {
    height: "100%",
    borderRadius: 8,
  },

  socCaption: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "600",
  },

  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },

  metric: {
    width: "48%",
    minHeight: 83,
    flexGrow: 1,
    padding: space.md,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    justifyContent: "space-between",
    gap: space.md,
  },

  metricTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  metricLabel: {
    color: colors.muted,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.7,
    flexShrink: 1,
  },

  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },

  metricValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  metricUnit: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
  },

  readingFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },

  readingFooterLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  readingFooterText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },

  readingTime: {
    color: colors.text,
    fontSize: 9,
    fontWeight: "700",
  },

  emptyReading: {
    alignItems: "center",
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    gap: space.md,
  },

  emptyReadingIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyReadingTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900",
  },

  emptyReadingText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: "center",
  },

  readButton: {
    paddingTop: space.xs,
  },

  // AUTONOMÍA

  rangePanel: {
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 13,
    backgroundColor: colors.surface,
    gap: space.md,
  },

  rangeHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
  },

  rangeIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  rangeInfo: {
    flex: 1,
    gap: 5,
  },

  rangeTitle: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },

  rangeDescription: {
    color: colors.muted,
    fontSize: 9,
    lineHeight: 15,
  },

  rangeDivider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
  },

  rangeStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  rangeStatusText: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
    flex: 1,
  },

  // INDICADORES

  statusIndicator: {
    width: 9,
    height: 9,
    borderRadius: 9,
    backgroundColor: colors.disabled,
    alignItems: "center",
    justifyContent: "center",
  },

  statusIndicatorActive: {
    backgroundColor: colors.accent,
  },

  statusIndicatorWarning: {
    backgroundColor: colors.warn,
  },

  statusIndicatorInner: {
    width: 4,
    height: 4,
    borderRadius: 4,
    backgroundColor: colors.text,
  },

  statusIndicatorInnerActive: {
    backgroundColor: colors.text,
  },

  statusIndicatorInnerWarning: {
    backgroundColor: colors.text,
  },

  // PIE

  bottomNote: {
    alignItems: "center",
    paddingVertical: space.lg,
  },

  bottomNoteText: {
    color: colors.disabled,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.3,
    textAlign: "center",
  },
});
