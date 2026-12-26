import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Animated,
  Pressable,
  Easing,
  useWindowDimensions,
} from "react-native";
import { router, usePathname } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Btn, IconButton, s as globalStyles } from "@/ui/components";
import {
  TripConditionsModal,
  type TripConditions,
} from "@/ui/TripConditionsModal";
import { RangeGauge } from "@/ui/RangeGauge";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { colors, space, type, effects } from "@/ui/theme";
import {
  useRange,
  useActiveTrip,
  useRefresh,
  useSettings,
  useKmSince,
} from "@/state/queries";
import {
  markFullCharge,
  startTrip,
  endTrip,
  logManualTrip,
} from "@/data/repositories/chargeRepo";
import {
  saveSetting,
  weightPresetLabel,
} from "@/data/repositories/settingsRepo";
import {
  startTracking,
  startWatch,
  stopTracking,
} from "@/platform/tracking/service";
import { scheduleIdleReminder } from "@/platform/notifications";

const ODO_DIGIT_HEIGHT = 34;

type OpenSelector = "gear" | "weight" | null;

function OdometerDigit({ digit }: { digit: string }) {
  const initialDigit = Number(digit);

  const [translateY] = useState(
    () => new Animated.Value(-((10 + initialDigit) * ODO_DIGIT_HEIGHT)),
  );

  const previousDigit = useRef(initialDigit);
  const currentPosition = useRef(10 + initialDigit);

  useEffect(() => {
    const nextDigit = Number(digit);
    const previous = previousDigit.current;

    if (!Number.isFinite(nextDigit) || nextDigit === previous) return;

    const steps = (nextDigit - previous + 10) % 10;
    const nextPosition = currentPosition.current + steps;

    previousDigit.current = nextDigit;
    currentPosition.current = nextPosition;

    Animated.timing(translateY, {
      toValue: -(nextPosition * ODO_DIGIT_HEIGHT),
      duration: 300 + steps * 35,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [digit, translateY]);

  return (
    <View style={h.odoDigitViewport}>
      <Animated.View style={[h.odoDigitTrack, { transform: [{ translateY }] }]}>
        {Array.from({ length: 30 }, (_, index) => (
          <View key={index} style={h.odoDigitCell}>
            <Text style={h.odoText}>{index % 10}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function DashboardNavbar() {
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  const items = [
    { label: "TABLERO", route: "/" },
    { label: "MAPA", route: "/map" },
    { label: "STATS", route: "/stats" },
    { label: "HISTORIAL", route: "/history" },
  ];

  const activeIndex =
    pathname === "/" || pathname.endsWith("/index")
      ? 0
      : pathname.endsWith("/map")
        ? 1
        : pathname.endsWith("/stats")
          ? 2
          : pathname.endsWith("/history")
            ? 3
            : 0;

  const [indicatorPosition] = useState(() => new Animated.Value(activeIndex));

  useEffect(() => {
    Animated.spring(indicatorPosition, {
      toValue: activeIndex,
      stiffness: 180,
      damping: 22,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, indicatorPosition]);

  const translateX = indicatorPosition.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [0, width / 4, width / 2, (width * 3) / 4],
  });

  return (
    <View style={h.navbar}>
      {items.map((item, index) => {
        const active = activeIndex === index;

        return (
          <Pressable
            key={item.route}
            style={h.navItem}
            onPress={() => {
              if (!active) router.navigate(item.route as any);
            }}>
            <Text style={[h.navLabel, active && h.navLabelActive]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}

      <Animated.View
        style={[h.navIndicator, { transform: [{ translateX }] }]}
      />
    </View>
  );
}

const h = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: space.sm,
    paddingBottom: 40,
    gap: space.lg,
  },

  // Encabezado
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: space.md,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  headerSubtitle: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 3,
  },

  // Navbar principal
  navbar: {
    height: 42,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    backgroundColor: "transparent",
    borderTopWidth: 0,
    borderBottomWidth: 0,
    marginTop: -space.sm,
  },

  navItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 7,
  },

  navLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  navLabelActive: {
    color: colors.accent,
  },

  navIndicator: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: "25%",
    height: 2,
    backgroundColor: colors.accent,
    borderRadius: 2,
  },

  // Modo de medición
  modeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: -space.sm,
    paddingHorizontal: space.md,
  },
  modeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  modeText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
  modeDescription: {
    color: colors.muted,
    fontSize: 10,
    letterSpacing: 0.5,
  },

  // Indicador principal
  heroSection: {
    alignItems: "center",
    paddingHorizontal: space.md,
    paddingTop: space.xs,
    paddingBottom: 0,
  },

  // Odómetro
  odoWrap: {
    alignItems: "center",
    marginTop: -7,
    gap: 4,
  },
  odoLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2.5,
  },
  odoDrum: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#080D11",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 5,
    gap: 2,
    overflow: "hidden",
  },
  odoDigitViewport: {
    width: 24,
    height: ODO_DIGIT_HEIGHT,
    overflow: "hidden",
    backgroundColor: "#101A21",
    borderRadius: 2,
    borderBottomWidth: 2,
    borderBottomColor: "#263945",
  },
  odoDigitTrack: {
    width: "100%",
  },
  odoDigitCell: {
    width: 24,
    height: ODO_DIGIT_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  odoText: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700",
    fontFamily: type.lcd,
    ...effects.digitalGlow,
  },
  odoUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "900",
    marginLeft: 5,
    letterSpacing: 1,
  },

  // Accesos rápidos
  quickActions: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 3,
  },
  quickAction: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  quickDivider: {
    width: 1,
    height: 34,
    backgroundColor: colors.surfaceBorder,
  },
  quickLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
    textAlign: "center",
  },

  // Métricas
  metricsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  metric: {
    flex: 1,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    gap: 7,
  },
  metricDivider: {
    borderLeftWidth: 1,
    borderLeftColor: colors.surfaceBorder,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 4,
  },
  metricValue: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "700",
    fontFamily: type.lcd,
    ...effects.digitalGlow,
  },
  metricUnit: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },

  // Selectores flotantes
  selectors: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    overflow: "visible",
    zIndex: 50,
    elevation: 15,
  },
  selectorBlock: {
    flex: 1,
    minWidth: 0,
    position: "relative",
    overflow: "visible",
  },

  // Card de cada selector
  selectorButton: {
    minHeight: 78,
    paddingHorizontal: 11,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: "#111A21",
    borderWidth: 1,
    borderColor: "#293945",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  selectorButtonOpen: {
    borderColor: colors.accent,
    backgroundColor: "#14221B",
  },
  selectorIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: "rgba(67,175,86,0.10)",
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  selectorIconActive: {
    backgroundColor: "rgba(67,175,86,0.18)",
    borderColor: colors.accent,
  },
  selectorIconText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: "900",
  },
  selectorInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  selectorLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  selectorCurrent: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  selectorValue: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
  },
  selectorChevron: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 1,
  },

  // Menú flotante
  selectorMenu: {
    position: "absolute",
    bottom: 86,
    left: 0,
    right: 0,
    backgroundColor: "#111A21",
    borderWidth: 1,
    borderColor: "#344653",
    borderRadius: 13,
    padding: 6,
    zIndex: 100,
    elevation: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  selectorMenuScroll: {
    maxHeight: 160,
  },
  selectorMenuContent: {
    gap: 4,
  },
  selectorMenuOption: {
    minHeight: 43,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0C1319",
  },
  selectorMenuOptionActive: {
    backgroundColor: "rgba(67,175,86,0.13)",
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.45)",
  },
  selectorMenuName: {
    flex: 1,
    color: "#D5DDE1",
    fontSize: 12,
    fontWeight: "700",
  },
  selectorMenuNameActive: {
    color: colors.accent,
  },
  selectorMenuValue: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "600",
    marginLeft: 6,
  },
  selectorEmpty: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    padding: 10,
  },

  // Acción principal
  actionArea: {
    gap: space.sm,
    paddingTop: space.xs,
  },
  actionHint: {
    color: colors.muted,
    fontSize: 10,
    textAlign: "center",
    letterSpacing: 1,
  },
});

export default function Home() {
  const [bootAnim] = useState(() => new Animated.Value(0));
  const [openSelector, setOpenSelector] = useState<OpenSelector>(null);

  const r = useRange();
  const { data: trip } = useActiveTrip();
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const snackbar = useSnackbar();
  const dlg = useDialog();

  const [registerOpen, setRegisterOpen] = useState(false);

  const manual = set?.measureMode === "manual";

  const odoBase = set && set.odometerKm > 0 ? set.odometerKm : null;
  const odoSince = useKmSince(set?.odometerAt ?? null);

  const gears = set?.gears ?? [];
  const weights = set?.weightPresets ?? [];

  const selectedGear =
    set && gears.length > 0 && gears[set.selectedGear]
      ? set.selectedGear
      : gears.length > 0
        ? 0
        : -1;

  const selectedWeight =
    set && weights.length > 0 && weights[set.selectedWeight]
      ? set.selectedWeight
      : weights.length > 0
        ? 0
        : -1;

  useEffect(() => {
    Animated.timing(bootAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [bootAnim]);

  const onStart = async () => {
    try {
      await saveSetting("motionPromptAt", null);
      await startTrip();
      await startTracking();
      refresh();
      router.push("/trip");
    } catch (e) {
      await endTrip();
      refresh();

      const msg = e instanceof Error ? e.message : String(e);

      if (msg.startsWith("PERMISO")) {
        router.push("/permissions");
      } else {
        dlg.alert("Error", msg);
      }
    }
  };

  const onCharge = () =>
    dlg.confirm({
      title: "Carga completa",
      message: "¿Reiniciar el contador de km desde la carga?",
      confirmLabel: "Sí, reiniciar",
      onConfirm: async () => {
        try {
          await endTrip();
          await markFullCharge();
        } catch (e) {
          dlg.alert(
            "No se pudo reiniciar",
            e instanceof Error ? e.message : String(e),
          );
          return;
        }

        try {
          await stopTracking();

          if (set?.autoTrip) await startWatch();

          await scheduleIdleReminder(set?.idleDays ?? 14);
        } catch {
          // La carga ya quedó registrada.
        }

        refresh();
      },
    });

  const onRegister = async (v: TripConditions) => {
    try {
      await logManualTrip({
        km: v.km ?? 0,
        weightKg: v.weightKg,
        gear: v.gear,
      });

      setRegisterOpen(false);
      refresh();
      snackbar.show({ message: "Viaje registrado" });
    } catch (e) {
      dlg.alert(
        "No se pudo registrar el viaje",
        e instanceof Error ? e.message : String(e),
      );
    }
  };

  const toggleSelector = (selector: Exclude<OpenSelector, null>) => {
    setOpenSelector((current) => (current === selector ? null : selector));
  };

  const selectGear = async (index: number) => {
    if (!gears[index]) return;

    try {
      await saveSetting("selectedGear", index);
      setOpenSelector(null);
      refresh();
    } catch (e) {
      dlg.alert(
        "No se pudo cambiar la marcha",
        e instanceof Error ? e.message : String(e),
      );
    }
  };

  const selectWeight = async (index: number) => {
    if (!weights[index]) return;

    try {
      await saveSetting("selectedWeight", index);
      setOpenSelector(null);
      refresh();
    } catch (e) {
      dlg.alert(
        "No se pudo cambiar el peso",
        e instanceof Error ? e.message : String(e),
      );
    }
  };

  const odometerValue =
    odoBase != null
      ? (odoBase + (odoSince.data ?? 0)).toFixed(0).padStart(6, "0")
      : null;

  const currentGear = gears[selectedGear];
  const currentWeight = weights[selectedWeight];

  return (
    <ScrollView
      style={globalStyles.screen}
      contentContainerStyle={h.screen}
      showsVerticalScrollIndicator={false}>
      {/* Encabezado */}
      <View style={h.header}>
        <View>
          <Text style={h.headerTitle}>RECORRIDO</Text>
          <Text style={h.headerSubtitle}>EVORANGE · CONTROL DE AUTONOMÍA</Text>
        </View>

        <Pressable
          onPress={() => router.push("/settings")}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Ajustes">
          <SymbolView
            name={{
              ios: "gearshape",
              android: "settings",
              web: "settings",
            }}
            tintColor={colors.text}
            size={23}
          />
        </Pressable>
      </View>

      {/* Modo de medición */}
      <View style={h.modeRow}>
        <SymbolView
          name={{
            ios: manual ? "pencil.line" : "location.fill",
            android: manual ? "edit" : "location_on",
            web: manual ? "edit" : "location_on",
          }}
          tintColor={colors.accent}
          size={15}
        />
        <Text style={h.modeText}>{manual ? "MANUAL" : "GPS"}</Text>
        <Text style={h.modeDescription}>
          {manual
            ? "REGISTRO DE DISTANCIA MANUAL"
            : "SEGUIMIENTO POR UBICACIÓN"}
        </Text>
      </View>

      {/* Navegación principal */}
      <DashboardNavbar />

      {/* Indicador de autonomía y odómetro */}
      <Animated.View
        style={[
          h.heroSection,
          {
            opacity: bootAnim,
            transform: [
              {
                scale: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          },
        ]}>
        <RangeGauge
          left={r ? r.left : null}
          usable={r ? r.usable : null}
          size={340}
          stroke={15}
        />

        {odometerValue != null && (
          <View style={h.odoWrap}>
            <Text style={h.odoLabel}>ODÓMETRO TOTAL</Text>

            <View style={h.odoDrum}>
              {odometerValue.split("").map((digit, i) => (
                <OdometerDigit key={i} digit={digit} />
              ))}

              <Text style={h.odoUnit}>KM</Text>
            </View>
          </View>
        )}
      </Animated.View>

      {/* Accesos rápidos */}
      <Animated.View
        style={[
          h.quickActions,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          },
        ]}>
        <View style={h.quickAction}>
          <IconButton
            ios="battery.100percent"
            android="battery_full"
            label="Carga completa"
            color={colors.accent}
            size={22}
            onPress={onCharge}
          />
          <Text style={h.quickLabel}>CARGA COMPLETA</Text>
        </View>

        <View style={h.quickDivider} />

        <View style={h.quickAction}>
          <IconButton
            ios="wrench.and.screwdriver"
            android="build"
            label="Mantenimiento"
            color={colors.accent}
            size={22}
            onPress={() => router.push("/maintenance")}
          />
          <Text style={h.quickLabel}>MANTENIMIENTO</Text>
        </View>

        <View style={h.quickDivider} />

        <View style={h.quickAction}>
          <IconButton
            ios="slider.horizontal.3"
            android="tune"
            label="Calibrar"
            color={colors.accent}
            size={22}
            onPress={() => router.push("/calibrate")}
          />
          <Text style={h.quickLabel}>CALIBRAR</Text>
        </View>
      </Animated.View>

      {/* Distancia y autonomía útil */}
      <Animated.View
        style={[
          h.metricsRow,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [15, 0],
                }),
              },
            ],
          },
        ]}>
        <View style={h.metric}>
          <Text style={h.metricLabel}>DISTANCIA RECORRIDA</Text>

          <View style={h.metricValueRow}>
            <Text style={h.metricValue}>{r ? r.km.toFixed(1) : "0.0"}</Text>
            <Text style={h.metricUnit}>KM</Text>
          </View>
        </View>

        <View style={[h.metric, h.metricDivider]}>
          <Text style={h.metricLabel}>AUTONOMÍA ÚTIL</Text>

          <View style={h.metricValueRow}>
            <Text style={h.metricValue}>
              {r?.usable != null ? r.usable.toFixed(1) : "--"}
            </Text>
            <Text style={h.metricUnit}>KM</Text>
          </View>
        </View>
      </Animated.View>

      {/* Selectores flotantes */}
      <Animated.View
        style={[
          h.selectors,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
          },
        ]}>
        {/* Marcha */}
        <View
          style={[
            h.selectorBlock,
            { zIndex: openSelector === "gear" ? 40 : 1 },
          ]}>
          <Pressable
            style={[
              h.selectorButton,
              openSelector === "gear" && h.selectorButtonOpen,
            ]}
            onPress={() => toggleSelector("gear")}
            accessibilityRole="button"
            accessibilityState={{ expanded: openSelector === "gear" }}
            accessibilityLabel="Seleccionar marcha">
            <View
              style={[
                h.selectorIcon,
                openSelector === "gear" && h.selectorIconActive,
              ]}>
              <Text style={h.selectorIconText}>↗</Text>
            </View>

            <View style={h.selectorInfo}>
              <Text style={h.selectorLabel}>MARCHA</Text>
              <Text style={h.selectorCurrent} numberOfLines={1}>
                {currentGear?.name ?? "Sin configurar"}
              </Text>
              {currentGear && (
                <Text style={h.selectorValue}>{currentGear.speedKmh} km/h</Text>
              )}
            </View>

            <Text style={h.selectorChevron}>
              {openSelector === "gear" ? "⌃" : "⌄"}
            </Text>
          </Pressable>

          {openSelector === "gear" && (
            <View style={h.selectorMenu}>
              {gears.length > 0 ? (
                <ScrollView
                  style={h.selectorMenuScroll}
                  contentContainerStyle={h.selectorMenuContent}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}>
                  {gears.map((gear, index) => {
                    const active = selectedGear === index;

                    return (
                      <Pressable
                        key={`${gear.name}-${index}`}
                        style={[
                          h.selectorMenuOption,
                          active && h.selectorMenuOptionActive,
                        ]}
                        onPress={() => selectGear(index)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}>
                        <Text
                          style={[
                            h.selectorMenuName,
                            active && h.selectorMenuNameActive,
                          ]}>
                          {gear.name}
                        </Text>
                        <Text style={h.selectorMenuValue}>
                          {gear.speedKmh} km/h
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <Text style={h.selectorEmpty}>
                  Configura las marchas en Ajustes.
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Peso y carga */}
        <View
          style={[
            h.selectorBlock,
            { zIndex: openSelector === "weight" ? 40 : 1 },
          ]}>
          <Pressable
            style={[
              h.selectorButton,
              openSelector === "weight" && h.selectorButtonOpen,
            ]}
            onPress={() => toggleSelector("weight")}
            accessibilityRole="button"
            accessibilityState={{ expanded: openSelector === "weight" }}
            accessibilityLabel="Seleccionar peso y carga">
            <View
              style={[
                h.selectorIcon,
                openSelector === "weight" && h.selectorIconActive,
              ]}>
              <Text style={h.selectorIconText}>KG</Text>
            </View>

            <View style={h.selectorInfo}>
              <Text style={h.selectorLabel}>PESO / CARGA</Text>
              <Text style={h.selectorCurrent} numberOfLines={1}>
                {currentWeight
                  ? weightPresetLabel(currentWeight)
                  : "Sin configurar"}
              </Text>
              {currentWeight && (
                <Text style={h.selectorValue}>{currentWeight.kg} kg</Text>
              )}
            </View>

            <Text style={h.selectorChevron}>
              {openSelector === "weight" ? "⌃" : "⌄"}
            </Text>
          </Pressable>

          {openSelector === "weight" && (
            <View style={h.selectorMenu}>
              {weights.length > 0 ? (
                <ScrollView
                  style={h.selectorMenuScroll}
                  contentContainerStyle={h.selectorMenuContent}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}>
                  {weights.map((weight, index) => {
                    const active = selectedWeight === index;

                    return (
                      <Pressable
                        key={`${weight.label}-${index}`}
                        style={[
                          h.selectorMenuOption,
                          active && h.selectorMenuOptionActive,
                        ]}
                        onPress={() => selectWeight(index)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}>
                        <Text
                          style={[
                            h.selectorMenuName,
                            active && h.selectorMenuNameActive,
                          ]}>
                          {weight.label}
                        </Text>
                        <Text style={h.selectorMenuValue}>{weight.kg} kg</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <Text style={h.selectorEmpty}>
                  Configura el vehículo en Ajustes.
                </Text>
              )}
            </View>
          )}
        </View>
      </Animated.View>

      {/* Acción principal */}
      <Animated.View
        style={[
          h.actionArea,
          {
            opacity: bootAnim,
            transform: [
              {
                translateY: bootAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [25, 0],
                }),
              },
            ],
          },
        ]}>
        {trip ? (
          <>
            <Text style={h.actionHint}>TIENES UN VIAJE EN CURSO</Text>
            <Btn
              label="VER VIAJE ACTIVO"
              onPress={() => router.push("/trip")}
            />
          </>
        ) : manual ? (
          <>
            <Text style={h.actionHint}>REGISTRA LA DISTANCIA DE TU VIAJE</Text>
            <Btn
              label="REGISTRAR VIAJE"
              onPress={() => setRegisterOpen(true)}
            />
          </>
        ) : (
          <>
            <Text style={h.actionHint}>LISTO PARA COMENZAR</Text>
            <Btn label="COMENZAR VIAJE" onPress={onStart} />
          </>
        )}
      </Animated.View>

      {/* Modal de registro manual */}
      <TripConditionsModal
        visible={registerOpen}
        title="Registrar viaje"
        confirmLabel="Guardar viaje"
        showKm
        requireKm
        weightPresets={weights}
        gears={gears}
        initialWeightIdx={selectedWeight >= 0 ? selectedWeight : null}
        initialGearIdx={selectedGear >= 0 ? selectedGear : null}
        onCancel={() => setRegisterOpen(false)}
        onConfirm={onRegister}
      />
    </ScrollView>
  );
}
