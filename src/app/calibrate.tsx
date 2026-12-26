import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Muted } from "@/ui/components";
import { colors, radius, space } from "@/ui/theme";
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
import { SymbolView } from "expo-symbols";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const transition = {
  duration: 260,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: {
    type: LayoutAnimation.Types.easeInEaseOut,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

function SectionTitle({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionNumber}>{number}</Text>
      <View style={styles.sectionHeadingText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

function BatterySelector({
  totalBars,
  bars,
  useSoc,
  soc,
  onSelectBars,
  onSelectSoc,
}: {
  totalBars: number;
  bars: number | null;
  useSoc: boolean;
  soc: number | null;
  onSelectBars: (value: number) => void;
  onSelectSoc: () => void;
}) {
  const selected = bars ?? -1;

  const remaining =
    useSoc && soc != null
      ? soc / 100
      : selected >= 0
        ? selected / totalBars
        : null;

  const levelColor =
    remaining == null
      ? colors.muted
      : remaining <= 0.25
        ? colors.crit
        : remaining <= 0.5
          ? colors.warn
          : colors.accent;

  return (
    <View style={styles.batterySelector}>
      <View style={styles.batteryTop}>
        <View>
          <Text style={styles.batteryCaption}>NIVEL RESTANTE</Text>
          <Text style={styles.batteryValue}>
            {useSoc && soc != null
              ? `${soc}%`
              : selected >= 0
                ? `${selected} / ${totalBars}`
                : "--"}
          </Text>
        </View>

        <View style={styles.batteryStatus}>
          <View
            style={[
              styles.batteryStatusDot,
              {
                backgroundColor: levelColor,
              },
            ]}
          />
          <Text style={styles.batteryStatusText}>
            {useSoc
              ? "SOC REAL"
              : selected >= 0
                ? "SELECCIONADO"
                : "SIN SELECCIÓN"}
          </Text>
        </View>
      </View>

      <View style={styles.batteryGraphicRow}>
        <View style={styles.batteryBody}>
          {Array.from({ length: totalBars }, (_, index) => {
            const level = index + 1;
            const active = !useSoc && selected >= level;

            return (
              <Pressable
                key={level}
                accessibilityRole="button"
                accessibilityLabel={`${level} barras restantes`}
                accessibilityState={{ selected: active && selected === level }}
                onPress={() => {
                  LayoutAnimation.configureNext(transition);
                  onSelectBars(level);
                }}
                style={({ pressed }) => [
                  styles.batteryCell,
                  active && { backgroundColor: levelColor },
                  pressed && styles.batteryCellPressed,
                ]}
              />
            );
          })}
        </View>

        <View style={styles.batteryTerminal} />
      </View>

      <View style={styles.batteryOptions}>
        <Pressable
          onPress={() => {
            LayoutAnimation.configureNext(transition);
            onSelectBars(0);
          }}
          style={({ pressed }) => [
            styles.zeroOption,
            !useSoc && selected === 0 && { backgroundColor: colors.crit },
            pressed && styles.optionPressed,
          ]}>
          <Text
            style={[
              styles.zeroOptionText,
              !useSoc && selected === 0 && styles.optionTextActive,
            ]}>
            0
          </Text>
        </Pressable>

        {Array.from({ length: totalBars }, (_, index) => {
          const level = index + 1;
          const active = !useSoc && selected === level;

          return (
            <Pressable
              key={level}
              onPress={() => {
                LayoutAnimation.configureNext(transition);
                onSelectBars(level);
              }}
              style={({ pressed }) => [
                styles.levelOption,
                active && { backgroundColor: levelColor },
                pressed && styles.optionPressed,
              ]}>
              <Text
                style={[
                  styles.levelOptionText,
                  active && styles.optionTextActive,
                ]}>
                {level}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.batteryFooter}>
        <Text style={styles.batteryFooterText}>VACÍA</Text>
        <Text style={styles.batteryFooterText}>COMPLETA</Text>
      </View>

      {soc != null ? (
        <Pressable
          onPress={() => {
            LayoutAnimation.configureNext(transition);
            onSelectSoc();
          }}
          style={({ pressed }) => [
            styles.socButton,
            useSoc && styles.socButtonActive,
            pressed && styles.optionPressed,
          ]}>
          <View style={styles.socButtonText}>
            <Text style={styles.socTitle}>Usar SOC real</Text>
            <Text style={styles.socSubtitle}>
              Lectura del sistema de batería
            </Text>
          </View>
          <Text style={[styles.socValue, useSoc && styles.optionTextActive]}>
            {soc}%
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ChoiceGroup({
  title,
  options,
  selectedIndex,
  onSelect,
}: {
  title: string;
  options: { label: string; value: number }[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <View style={styles.choiceGroup}>
      <Text style={styles.choiceTitle}>{title}</Text>
      <View style={styles.choiceOptions}>
        {options.map((option, index) => {
          const active = selectedIndex === index;

          return (
            <Pressable
              key={`${option.label}-${index}`}
              onPress={() => {
                LayoutAnimation.configureNext(transition);
                onSelect(index);
              }}
              style={({ pressed }) => [
                styles.choice,
                active && styles.choiceActive,
                pressed && styles.optionPressed,
              ]}>
              <Text
                numberOfLines={1}
                style={[styles.choiceText, active && styles.choiceTextActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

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
  const [gearOverride, setGearOverride] = useState<number | null>(null);
  const [weightOverride, setWeightOverride] = useState<number | null>(null);

  const gearIdx = gearOverride ?? set?.selectedGear ?? 0;
  const weightIdx = weightOverride ?? set?.selectedWeight ?? 0;
  const [entrance] = useState(() => new Animated.Value(0));
  const [resultOpacity] = useState(() => new Animated.Value(0));
  const [resultTranslate] = useState(() => new Animated.Value(10));

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const hasSoc = bat.useForRange && bat.last != null;
  const totalBars = set?.batteryBars ?? 4;

  const gear = set?.gears[gearIdx] ?? set?.gears[0];
  const weight = set?.weightPresets[weightIdx] ?? set?.weightPresets[0];

  const cond: Conditions | null =
    gear && weight ? { speedKmh: gear.speedKmh, weightKg: weight.kg } : null;

  const fractionUsed =
    useSoc && bat.last
      ? usedFromSoc(bat.last.soc)
      : bars != null
        ? 1 - bars / totalBars
        : null;

  const preview =
    c && set && cond && fractionUsed != null && c.kmTotal > 0
      ? updateRange(
          set.rangeKm,
          c.kmTotal * consumptionRatio(set.rangeModel, cond),
          fractionUsed,
        )
      : null;

  const usedPct = fractionUsed != null ? Math.round(fractionUsed * 100) : null;

  const enough =
    fractionUsed != null && fractionUsed >= MIN_CALIBRATION_FRACTION;

  useEffect(() => {
    if (preview != null && enough) {
      resultOpacity.setValue(0);
      resultTranslate.setValue(10);

      Animated.parallel([
        Animated.timing(resultOpacity, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(resultTranslate, {
          toValue: 0,
          duration: 350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [preview, enough, resultOpacity, resultTranslate]);

  const startCycle = async () => {
    await markFullCharge(totalBars);
    refresh();
    show({ message: "Ciclo de medición iniciado" });
  };

  const apply = async () => {
    if (!set) return;

    if (!c) {
      return dlg.alert(
        "Sin ciclo de medición",
        "Inicia un ciclo de medición antes de calibrar.",
      );
    }

    if (c.kmTotal <= 0) {
      return dlg.alert(
        "Sin km medidos",
        "Recorre algunos kilómetros (GPS o modo manual) y vuelve a calibrar. Cualquier tramo sirve.",
      );
    }

    if (fractionUsed == null) {
      return dlg.alert(
        "Elige el nivel final",
        "Selecciona las barras restantes (o el SOC real) antes de aplicar.",
      );
    }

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
      await setLevelEnd(c.id, barsLeft);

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

    if (c.levelEndBars != null) {
      dlg.confirm({
        title: "Ya calibraste esta carga",
        message:
          "Calibrar otra vez puede distorsionar la estimación. ¿Continuar?",
        confirmLabel: "Continuar",
        onConfirm: run,
      });
    } else {
      await run();
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 28 },
      ]}
      showsVerticalScrollIndicator={false}>
      <Animated.View
        style={{
          opacity: entrance,
          transform: [
            {
              translateY: entrance.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
          ],
        }}>
        <View style={styles.intro}>
          <View style={styles.introIndicator} />
          <View style={styles.introContent}>
            <Text style={styles.introTitle}>PRECISIÓN DE AUTONOMÍA</Text>
            <Text style={styles.introText}>
              Ajusta la estimación de tu vehículo con los kilómetros recorridos
              y el consumo real de batería.
            </Text>
          </View>
        </View>

        {c ? (
          <>
            <View style={styles.cycleSection}>
              <SectionTitle
                number="01"
                title="CICLO DE MEDICIÓN"
                subtitle="Recorrido acumulado desde la última carga completa"
              />

              <View style={styles.distanceRow}>
                <View style={styles.distanceValueContainer}>
                  <Text style={styles.distanceValue}>
                    {c.kmTotal.toFixed(1)}
                  </Text>
                  <Text style={styles.distanceUnit}>KM</Text>
                </View>

                <View style={styles.cycleBadge}>
                  <SymbolView
                    name="waveform"
                    size={13}
                    tintColor={colors.accent}
                  />
                  <Text style={styles.cycleBadgeText}>EN CURSO</Text>
                </View>
              </View>

              <View style={styles.cycleLine}>
                <View style={styles.cycleLineFill} />
              </View>
            </View>

            <View style={[styles.section, styles.batterySection]}>
              <SectionTitle
                number="02"
                title="NIVEL FINAL DE BATERÍA"
                subtitle="Indica cuánta energía queda en este momento"
              />

              <BatterySelector
                totalBars={totalBars}
                bars={bars}
                useSoc={useSoc}
                soc={hasSoc ? bat.last!.soc : null}
                onSelectBars={(value) => {
                  setBars(value);
                  setUseSoc(false);
                }}
                onSelectSoc={() => {
                  setUseSoc(true);
                  setBars(null);
                }}
              />

              {usedPct != null ? (
                <View style={styles.usedIndicator}>
                  <Text style={styles.usedLabel}>BATERÍA CONSUMIDA</Text>
                  <Text style={styles.usedValue}>{usedPct}%</Text>
                </View>
              ) : null}
            </View>

            <View style={[styles.section, styles.conditionsSection]}>
              <SectionTitle
                number="03"
                title="CONDICIONES DEL RECORRIDO"
                subtitle="Selecciona las condiciones utilizadas durante la medición"
              />

              <ChoiceGroup
                title="MARCHA"
                options={(set?.gears ?? []).map((g) => ({
                  label: g.name,
                  value: g.speedKmh,
                }))}
                selectedIndex={gearIdx}
                onSelect={setGearOverride}
              />

              <ChoiceGroup
                title="PESO / CARGA"
                options={(set?.weightPresets ?? []).map((w) => ({
                  label: weightPresetLabel(w),
                  value: w.kg,
                }))}
                selectedIndex={weightIdx}
                onSelect={setWeightOverride}
              />
            </View>

            {c.kmTotal === 0 ? (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>AÚN SIN RECORRIDO</Text>
                <Text style={styles.noticeText}>
                  Recorre algunos kilómetros con GPS o modo manual. El ciclo
                  acumulará la distancia automáticamente.
                </Text>
              </View>
            ) : usedPct == null ? (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>FALTA EL NIVEL FINAL</Text>
                <Text style={styles.noticeText}>
                  Selecciona las barras restantes o utiliza el SOC real para
                  calcular la estimación.
                </Text>
              </View>
            ) : !enough ? (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>MEDICIÓN INSUFICIENTE</Text>
                <Text style={styles.noticeText}>
                  Has consumido un {usedPct}% de batería. Necesitas al menos el{" "}
                  {Math.round(MIN_CALIBRATION_FRACTION * 100)}% para calibrar.
                  Puedes seguir recorriendo kilómetros y volver después.
                </Text>

                <View style={styles.minimumTrack}>
                  <View
                    style={[
                      styles.minimumFill,
                      {
                        width: `${Math.min(
                          100,
                          (fractionUsed! / MIN_CALIBRATION_FRACTION) * 100,
                        )}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : (
              <>
                {preview != null ? (
                  <Animated.View
                    style={[
                      styles.resultSection,
                      {
                        opacity: resultOpacity,
                        transform: [{ translateY: resultTranslate }],
                      },
                    ]}>
                    <Text style={styles.resultEyebrow}>AUTONOMÍA ESTIMADA</Text>
                    <View style={styles.resultValueRow}>
                      <Text style={styles.resultValue}>
                        {preview.toFixed(1)}
                      </Text>
                      <Text style={styles.resultUnit}>KM</Text>
                    </View>
                    <Text style={styles.resultDescription}>
                      Proyección para una carga completa
                    </Text>
                  </Animated.View>
                ) : null}

                <Btn label="Aplicar calibración" onPress={apply} />

                <Text style={styles.helperText}>
                  Cuanto mayor sea el tramo medido, más representativa será la
                  estimación.
                </Text>
              </>
            )}
          </>
        ) : (
          <View style={styles.emptyCycle}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>↗</Text>
            </View>

            <Text style={styles.emptyTitle}>SIN CICLO DE MEDICIÓN</Text>

            <Text style={styles.emptyText}>
              Inicia un ciclo desde una carga completa. Después podrás recorrer
              normalmente y utilizar cualquier tramo válido para calibrar la
              autonomía.
            </Text>

            <Btn label="Iniciar ciclo de medición" onPress={startCycle} />
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },

  batterySection: {
    paddingTop: space.sm,
  },

  conditionsSection: {
    marginTop: space.sm,
  },

  content: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    gap: space.lg,
  },

  intro: {
    flexDirection: "row",
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },

  introIndicator: {
    width: 3,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },

  introContent: {
    flex: 1,
    gap: 5,
  },

  introTitle: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },

  introText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },

  section: {
    gap: space.md,
  },

  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  sectionNumber: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  sectionHeadingText: {
    flex: 1,
    gap: 3,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  sectionSubtitle: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
  },

  cycleSection: {
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },

  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  distanceValueContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },

  distanceValue: {
    color: colors.text,
    fontSize: 38,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    fontFamily: "DSEG7-Classic",
  },

  distanceUnit: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "900",
  },

  cycleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
  },

  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 10,
    backgroundColor: colors.accent,
  },

  cycleBadgeText: {
    color: colors.accent,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
  },

  cycleLine: {
    height: 3,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    overflow: "hidden",
  },

  cycleLineFill: {
    width: "100%",
    height: "100%",
    backgroundColor: colors.accent,
    opacity: 0.65,
  },

  batterySelector: {
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
  },

  batteryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  batteryCaption: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },

  batteryValue: {
    color: colors.text,
    fontSize: 27,
    fontWeight: "900",
    marginTop: 3,
    fontVariant: ["tabular-nums"],
  },

  batteryStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  batteryStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 10,
  },

  batteryStatusText: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
  },

  batteryGraphicRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.xs,
  },

  batteryBody: {
    flex: 1,
    height: 43,
    borderWidth: 2,
    borderColor: colors.surfaceBorder,
    borderRadius: 7,
    padding: 5,
    flexDirection: "row",
    gap: 5,
  },

  batteryCell: {
    flex: 1,
    borderRadius: 3,
    backgroundColor: colors.surfaceAlt,
  },

  batteryCellActive: {
    backgroundColor: colors.accent,
  },

  batteryCellPressed: {
    opacity: 0.65,
  },

  batteryTerminal: {
    width: 6,
    height: 16,
    backgroundColor: colors.surfaceBorder,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },

  batteryOptions: {
    flexDirection: "row",
    gap: 6,
  },

  zeroOption: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },

  zeroOptionActive: {
    backgroundColor: colors.accent,
  },

  zeroOptionText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },

  levelOption: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },

  levelOptionActive: {
    backgroundColor: colors.accent,
  },

  levelOptionText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },

  optionTextActive: {
    color: colors.background,
  },

  optionPressed: {
    opacity: 0.7,
  },

  batteryFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  batteryFooterText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },

  usedIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  usedLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
  },

  usedValue: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  socButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: space.sm,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.md,
  },

  socButtonActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceAlt,
  },

  socButtonText: {
    gap: 3,
  },

  socTitle: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },

  socSubtitle: {
    color: colors.muted,
    fontSize: 9,
  },

  socValue: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: "900",
  },

  choiceGroup: {
    gap: space.sm,
  },

  choiceTitle: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.9,
  },

  choiceOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },

  choice: {
    minHeight: 39,
    paddingHorizontal: 13,
    paddingVertical: 9,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.md,
  },

  choiceActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },

  choiceText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
  },

  choiceTextActive: {
    color: colors.accent,
    fontWeight: "900",
  },

  notice: {
    marginTop: space.md,
    padding: space.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.warn,
    backgroundColor: colors.surface,
    gap: space.sm,
  },

  noticeTitle: {
    color: colors.warn,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.9,
  },

  noticeText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 18,
  },

  minimumTrack: {
    height: 4,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden",
  },

  minimumFill: {
    height: "100%",
    backgroundColor: colors.warn,
    borderRadius: 10,
  },

  resultSection: {
    paddingVertical: space.md,
    paddingHorizontal: space.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.surfaceBorder,
    gap: 5,
  },

  resultEyebrow: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },

  resultValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 9,
  },

  resultValue: {
    color: colors.text,
    fontSize: 43,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
    fontFamily: "DSEG7-Classic",
  },

  resultUnit: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900",
  },

  resultDescription: {
    color: colors.muted,
    fontSize: 10,
  },

  helperText: {
    color: colors.muted,
    fontSize: 10,
    textAlign: "center",
    lineHeight: 16,
  },

  emptyCycle: {
    paddingVertical: space.xl,
    gap: space.md,
    alignItems: "flex-start",
  },

  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },

  emptyIconText: {
    color: colors.accent,
    fontSize: 25,
    fontWeight: "800",
  },

  emptyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  emptyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
});
