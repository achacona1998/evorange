import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { eq } from "drizzle-orm";
import { Ionicons } from "@expo/vector-icons";

import { db } from "@/data/db/client";
import { settings, trips, charges } from "@/data/db/schema";
import { TabHeader } from "@/ui/TabNavigation";
import { colors, radius, space } from "@/ui/theme";
import { formatTime } from "@/ui/format";
import {
  readBasicInfo,
  requestBlePermissions,
  scanDevices,
  type BmsDevice,
  type BmsReading,
} from "@/platform/bms/client";

function Metric({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueRow}>
        <Text style={styles.metricValue}>{value}</Text>
        {unit ? <Text style={styles.metricUnit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

function SectionTitle({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
    </View>
  );
}

export default function Debug() {
  const insets = useSafeAreaInsets();

  const { data } = useQuery({
    queryKey: ["debug"],
    refetchInterval: 2000,
    queryFn: async () => {
      const hb = await db
        .select()
        .from(settings)
        .where(eq(settings.key, "debugHeartbeat"));

      const t = await db.select().from(trips);
      const c = await db.select().from(charges);

      return {
        hb: hb[0] ? JSON.parse(hb[0].value) : null,
        trips: t.length,
        charges: c.length,
        km: c.reduce((a, x) => a + x.kmTotal, 0),
      };
    },
  });

  const [devices, setDevices] = useState<BmsDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<BmsReading | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scan = async () => {
    setError(null);
    setResult(null);
    setDevices([]);

    const ok = await requestBlePermissions();

    if (!ok) {
      setError("Permisos de Bluetooth denegados");
      return;
    }

    setScanning(true);

    try {
      const found = await scanDevices((device) =>
        setDevices((prev) =>
          prev.some((item) => item.id === device.id) ? prev : [...prev, device],
        ),
      );

      setDevices(found);
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setScanning(false);
    }
  };

  const read = async (id: string) => {
    setReading(true);
    setError(null);
    setResult(null);

    try {
      setResult(await readBasicInfo(id));
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setReading(false);
    }
  };

  // Esta pantalla solo está disponible durante el desarrollo.
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xl },
      ]}
      showsVerticalScrollIndicator={false}>
      <TabHeader title="DIAGNÓSTICO" />

      <View style={styles.headerSection}>
        <Text style={styles.eyebrow}>HERRAMIENTAS INTERNAS</Text>
        <Text style={styles.heading}>Estado del sistema</Text>
        <Text style={styles.subtitle}>
          Información técnica para verificar el registro de recorridos, la
          actividad en segundo plano y la comunicación con la batería.
        </Text>
      </View>

      {/* ACTIVIDAD GPS */}

      <SectionTitle title="ACTIVIDAD GPS" detail="ACTUALIZACIÓN CADA 2 S" />

      <View style={styles.mainCard}>
        <View style={styles.cardTop}>
          <View style={styles.cardIcon}>
            <Ionicons name="pulse-outline" size={21} color={colors.accent} />
          </View>

          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>MONITOREO</Text>
          </View>
        </View>

        <Text style={styles.cardLabel}>ÚLTIMO LATIDO DE LA TAREA GPS</Text>

        <Text style={styles.heartbeatValue}>
          {data?.hb ? formatTime(data.hb.at) : "Sin actividad"}
        </Text>

        <Text style={styles.heartbeatCaption}>
          {data?.hb
            ? `${data.hb.points} puntos registrados`
            : "Todavía no se ha registrado ningún latido."}
        </Text>

        <View style={styles.separator} />

        <View style={styles.metricsGrid}>
          <Metric label="VIAJES" value={String(data?.trips ?? 0)} />
          <Metric label="CARGAS" value={String(data?.charges ?? 0)} />
          <Metric
            label="DISTANCIA"
            value={(data?.km ?? 0).toFixed(2)}
            unit="km"
          />
        </View>
      </View>

      {/* PRUEBA EN SEGUNDO PLANO */}

      <SectionTitle title="PRUEBA EN SEGUNDO PLANO" />

      <View style={styles.infoCard}>
        <View style={styles.infoHeader}>
          <Ionicons
            name="phone-portrait-outline"
            size={19}
            color={colors.accent}
          />
          <Text style={styles.infoTitle}>PROCEDIMIENTO DE VALIDACIÓN</Text>
        </View>

        <View style={styles.testStep}>
          <Text style={styles.testNumber}>01</Text>
          <Text style={styles.testText}>
            Inicia un viaje y recorre aproximadamente 200 metros.
          </Text>
        </View>

        <View style={styles.testStep}>
          <Text style={styles.testNumber}>02</Text>
          <Text style={styles.testText}>
            Apaga la pantalla durante 2 minutos.
          </Text>
        </View>

        <View style={styles.testStep}>
          <Text style={styles.testNumber}>03</Text>
          <Text style={styles.testText}>
            Cierra la app deslizándola desde las aplicaciones recientes.
          </Text>
        </View>

        <View style={styles.testStep}>
          <Text style={styles.testNumber}>04</Text>
          <Text style={styles.testText}>
            Recorre otros 200 metros y vuelve a abrir EvoRange.
          </Text>
        </View>

        <View style={styles.testResult}>
          <Ionicons
            name="checkmark-circle-outline"
            size={18}
            color={colors.accent}
          />
          <Text style={styles.testResultText}>
            Si el latido y los kilómetros avanzaron, la tarea está registrando
            actividad en segundo plano.
          </Text>
        </View>
      </View>

      {/* DIAGNÓSTICO BMS */}

      <SectionTitle title="DIAGNÓSTICO BMS" detail="BLUETOOTH LE" />

      <View style={styles.mainCard}>
        <View style={styles.cardTop}>
          <View style={styles.cardIcon}>
            <Ionicons name="bluetooth" size={21} color={colors.accent} />
          </View>

          <Text style={styles.cardLabel}>LECTURA DEL REGISTRO 0x03</Text>
        </View>

        <Text style={styles.bmsTitle}>Batería por Bluetooth</Text>
        <Text style={styles.bmsDescription}>
          Busca dispositivos BMS cercanos y selecciona uno para consultar sus
          datos técnicos.
        </Text>

        <Pressable
          onPress={scan}
          style={({ pressed }) => [
            styles.scanButton,
            pressed && styles.pressed,
          ]}>
          <Ionicons
            name={scanning ? "radio-outline" : "search-outline"}
            size={18}
            color={colors.background}
          />
          <Text style={styles.scanButtonText}>
            {scanning ? "BUSCANDO DISPOSITIVOS..." : "ESCANEAR BMS"}
          </Text>
        </Pressable>

        {devices.length > 0 && (
          <View style={styles.deviceSection}>
            <Text style={styles.deviceSectionTitle}>
              DISPOSITIVOS ENCONTRADOS ({devices.length})
            </Text>

            {devices.map((device) => (
              <Pressable
                key={device.id}
                onPress={() => read(device.id)}
                style={({ pressed }) => [
                  styles.deviceRow,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.deviceIcon}>
                  <Ionicons
                    name="hardware-chip-outline"
                    size={19}
                    color={colors.accent}
                  />
                </View>

                <View style={styles.deviceInfo}>
                  <Text style={styles.deviceName} numberOfLines={1}>
                    {device.name ?? "Dispositivo BMS"}
                  </Text>
                  <Text style={styles.deviceId} numberOfLines={1}>
                    {device.id}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.muted}
                />
              </Pressable>
            ))}
          </View>
        )}

        {scanning && (
          <Text style={styles.statusMessage}>
            Buscando dispositivos Bluetooth cercanos...
          </Text>
        )}

        {reading && (
          <Text style={styles.statusMessage}>
            Leyendo información del BMS...
          </Text>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={colors.crit}
            />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {result && (
          <View style={styles.readingSection}>
            <View style={styles.readingHeader}>
              <Text style={styles.readingTitle}>RESULTADO DE LECTURA</Text>
              <View style={styles.readingBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.readingBadgeText}>RECIBIDO</Text>
              </View>
            </View>

            <View style={styles.socPanel}>
              <Text style={styles.socLabel}>ESTADO DE CARGA</Text>
              <View style={styles.socValueRow}>
                <Text style={styles.socValue}>{result.soc}</Text>
                <Text style={styles.socUnit}>%</Text>
              </View>
              <View style={styles.socTrack}>
                <View
                  style={[
                    styles.socFill,
                    {
                      width: `${Math.max(0, Math.min(100, result.soc))}%`,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.readingGrid}>
              <Metric
                label="VOLTAJE"
                value={(result.voltageMv / 1000).toFixed(2)}
                unit="V"
              />
              <Metric
                label="CORRIENTE"
                value={(result.currentMa / 1000).toFixed(2)}
                unit="A"
              />
              <Metric
                label="CAPACIDAD RESTANTE"
                value={result.remainingCapacityAh.toFixed(2)}
                unit="Ah"
              />
              <Metric
                label="CAPACIDAD NOMINAL"
                value={result.nominalCapacityAh.toFixed(2)}
                unit="Ah"
              />
              <Metric
                label="TEMPERATURA"
                value={
                  result.tempMaxC != null ? result.tempMaxC.toFixed(1) : "—"
                }
                unit={result.tempMaxC != null ? "°C" : undefined}
              />
              <Metric label="CICLOS" value={String(result.cycles)} />
            </View>

            <View style={styles.rawPanel}>
              <Text style={styles.rawLabel}>RESPUESTA RAW</Text>
              <Text selectable style={styles.rawText}>
                {result.raw}
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Ionicons name="code-slash-outline" size={15} color={colors.muted} />
        <Text style={styles.footerText}>
          EVORANGE · HERRAMIENTAS DE DESARROLLO
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.md,
  },
  headerSection: {
    marginBottom: space.xl + space.md + 5,
    gap: space.xs,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  heading: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: space.md,
    marginBottom: space.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  sectionDetail: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  mainCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.ok,
  },
  liveText: {
    color: colors.ok,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  cardLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  heartbeatValue: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "900",
    marginTop: -space.xs,
  },
  heartbeatCaption: {
    color: colors.muted,
    fontSize: 11,
  },
  separator: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
    marginVertical: space.xs,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },
  metric: {
    width: "48%",
    flexGrow: 1,
    minHeight: 65,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: space.md,
    justifyContent: "center",
    gap: 5,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  metricValue: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  metricUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    marginBottom: space.xs,
  },
  infoTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  testStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
  },
  testNumber: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "900",
    width: 24,
    paddingTop: 2,
  },
  testText: {
    flex: 1,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  testResult: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: space.md,
    marginTop: space.xs,
  },
  testResultText: {
    flex: 1,
    color: colors.text,
    fontSize: 11,
    lineHeight: 18,
  },
  bmsTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  bmsDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  scanButton: {
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: space.sm,
    marginTop: space.xs,
  },
  scanButtonText: {
    color: colors.background,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  deviceSection: {
    gap: space.sm,
    marginTop: space.sm,
  },
  deviceSectionTitle: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: space.md,
  },
  deviceIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  deviceInfo: {
    flex: 1,
    gap: 3,
  },
  deviceName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  deviceId: {
    color: colors.muted,
    fontSize: 9,
  },
  statusMessage: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: space.xs,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.crit,
  },
  errorText: {
    flex: 1,
    color: colors.crit,
    fontSize: 11,
    lineHeight: 17,
  },
  readingSection: {
    gap: space.md,
    marginTop: space.md,
  },
  readingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  readingTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  readingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  readingBadgeText: {
    color: colors.ok,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  socPanel: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  socLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  socValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
  },
  socValue: {
    color: colors.accent,
    fontSize: 37,
    fontWeight: "900",
  },
  socUnit: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: "800",
  },
  socTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceBorder,
    overflow: "hidden",
  },
  socFill: {
    height: "100%",
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
  },
  readingGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },
  rawPanel: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: space.md,
    gap: space.sm,
  },
  rawLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  rawText: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 16,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    marginTop: space.md,
    paddingVertical: space.md,
  },
  footerText: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  pressed: {
    opacity: 0.65,
  },
});
