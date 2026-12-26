import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Btn, Chip, EmptyState } from "@/ui/components";
import { colors, radius, space } from "@/ui/theme";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { formatDate } from "@/ui/format";
import {
  addMaintenance,
  listMaintenance,
  markDone,
  updateMaintenance,
  totalKm,
  kmPerDay,
  deleteMaintenance,
  restoreMaintenance,
  type MaintenanceRow,
} from "@/data/repositories/maintenanceRepo";

const DAY_MS = 86_400_000;

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const layoutTransition = {
  duration: 280,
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

const PRESETS: {
  name: string;
  intervalKm: number;
  intervalDays: number | null;
}[] = [
  { name: "Presión de llantas", intervalKm: 0, intervalDays: 30 },
  { name: "Revisión de frenos", intervalKm: 500, intervalDays: null },
  { name: "Aceite / lubricación", intervalKm: 1000, intervalDays: null },
  { name: "Cadena y transmisión", intervalKm: 500, intervalDays: null },
  { name: "Revisión de batería", intervalKm: 0, intervalDays: 90 },
  { name: "Limpieza general", intervalKm: 0, intervalDays: 60 },
];

type Draft = {
  name: string;
  intervalKm: string;
  intervalDays: string;
};

type Preset = (typeof PRESETS)[number];

const emptyDraft: Draft = {
  name: "",
  intervalKm: "",
  intervalDays: "",
};

const draftFrom = (p: Preset): Draft => ({
  name: p.name,
  intervalKm: p.intervalKm > 0 ? String(p.intervalKm) : "",
  intervalDays: p.intervalDays != null ? String(p.intervalDays) : "",
});

function dueInfo(
  item: MaintenanceRow,
  odo: number,
  kmRate: number,
  now: number,
) {
  const kmLeft =
    item.intervalKm > 0 ? item.lastDoneKm + item.intervalKm - odo : null;

  const dayLeft =
    item.intervalDays != null && item.lastDoneAt != null
      ? item.lastDoneAt / DAY_MS + item.intervalDays - now / DAY_MS
      : null;

  const kmPct =
    item.intervalKm > 0 ? (odo - item.lastDoneKm) / item.intervalKm : 0;

  const dayPct =
    item.intervalDays != null && item.lastDoneAt != null
      ? (now - item.lastDoneAt) / (item.intervalDays * DAY_MS)
      : 0;

  const pct = Math.max(kmPct, dayPct);

  const over =
    (kmLeft != null && kmLeft <= 0) || (dayLeft != null && dayLeft <= 0);

  const soon = !over && pct >= 0.8;

  const parts: string[] = [];

  if (kmLeft != null) {
    parts.push(
      kmLeft <= 0
        ? `Vencido hace ${Math.abs(kmLeft).toFixed(0)} km`
        : `Faltan ${kmLeft.toFixed(0)} km`,
    );
  }

  if (dayLeft != null) {
    parts.push(
      dayLeft <= 0
        ? `Vencido hace ${Math.abs(dayLeft).toFixed(0)} días`
        : `Faltan ${Math.ceil(dayLeft)} días`,
    );
  }

  let etaDays: number | null = null;

  if (kmLeft != null && kmLeft > 0 && kmRate > 0) {
    etaDays = kmLeft / kmRate;
  }

  if (dayLeft != null && dayLeft > 0) {
    etaDays = etaDays == null ? dayLeft : Math.min(etaDays, dayLeft);
  }

  const eta = etaDays != null && etaDays > 0 ? now + etaDays * DAY_MS : null;

  return {
    pct,
    over,
    soon,
    color: over ? colors.crit : soon ? colors.warn : colors.ok,
    detail: parts.join(" · "),
    eta,
    kmLeft,
    dayLeft,
  };
}

function ProgressBar({ pct, color }: { pct: number; color: string }) {
  const width = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.timing(width, {
      toValue: Math.min(100, Math.max(0, pct * 100)),
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pct, width]);

  return (
    <View style={styles.progressTrack}>
      <Animated.View
        style={[
          styles.progressFill,
          {
            width: width.interpolate({
              inputRange: [0, 100],
              outputRange: ["0%", "100%"],
            }),
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

type FormValue = {
  name: string;
  intervalKm: number;
  intervalDays: number | null;
};

function TaskForm({
  title,
  confirmLabel,
  initial,
  onCancel,
  onConfirm,
}: {
  title: string;
  confirmLabel: string;
  initial: Draft;
  onCancel: () => void;
  onConfirm: (v: FormValue) => void;
}) {
  const [name, setName] = useState(initial.name);
  const [km, setKm] = useState(initial.intervalKm);
  const [days, setDays] = useState(initial.intervalDays);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const k = Number(km.replace(",", "."));
    const d = Number(days.replace(",", "."));

    const intervalKm = isFinite(k) && k > 0 ? k : 0;
    const intervalDays = isFinite(d) && d > 0 ? d : null;

    if (!name.trim()) {
      return setError("Escribe el nombre de la tarea.");
    }

    if (intervalKm <= 0 && intervalDays == null) {
      return setError("Indica cada cuántos km o cada cuántos días.");
    }

    onConfirm({
      name: name.trim(),
      intervalKm,
      intervalDays,
    });
  };

  return (
    <KeyboardAvoidingView style={modal.backdrop} behavior="padding">
      <ScrollView
        contentContainerStyle={modal.scroll}
        keyboardShouldPersistTaps="handled">
        <View style={modal.card}>
          <Text style={modal.eyebrow}>CONFIGURACIÓN</Text>
          <Text style={modal.title}>{title}</Text>

          <Text style={modal.label}>Nombre de la tarea</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ej. Presión de llantas"
            placeholderTextColor={colors.muted}
            style={modal.input}
          />

          <Text style={modal.label}>Intervalo por kilómetros</Text>
          <TextInput
            value={km}
            onChangeText={setKm}
            keyboardType="numeric"
            placeholder="0 = sin límite"
            placeholderTextColor={colors.muted}
            style={modal.input}
          />

          <Text style={modal.label}>Intervalo por días</Text>
          <TextInput
            value={days}
            onChangeText={setDays}
            keyboardType="numeric"
            placeholder="0 = sin límite"
            placeholderTextColor={colors.muted}
            style={modal.input}
          />

          {error ? <Text style={modal.error}>{error}</Text> : null}

          <Btn label={confirmLabel} onPress={submit} />
          <Btn label="Cancelar" kind="ghost" onPress={onCancel} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TaskFormModal({
  visible,
  title,
  confirmLabel,
  initial,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  confirmLabel: string;
  initial: Draft;
  onCancel: () => void;
  onConfirm: (v: FormValue) => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      {visible ? (
        <TaskForm
          title={title}
          confirmLabel={confirmLabel}
          initial={initial}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}

function AnimatedDetails({ children }: { children: React.ReactNode }) {
  const opacity = useState(() => new Animated.Value(0))[0];
  const translateY = useState(() => new Animated.Value(-7))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ translateY }],
      }}>
      {children}
    </Animated.View>
  );
}

export default function Maintenance() {
  const insets = useSafeAreaInsets();
  const q = useQueryClient();
  const { show } = useSnackbar();
  const dlg = useDialog();
  const screenOpacity = useState(() => new Animated.Value(0))[0];
  const screenTranslate = useState(() => new Animated.Value(12))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(screenTranslate, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [screenOpacity, screenTranslate]);

  const { data: items = [] } = useQuery({
    queryKey: ["maint"],
    queryFn: listMaintenance,
  });

  const { data: odo = 0 } = useQuery({
    queryKey: ["odo"],
    queryFn: totalKm,
  });

  const { data: kmRate = 0 } = useQuery({
    queryKey: ["maintRate"],
    queryFn: () => kmPerDay(30),
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRow | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const reload = () => q.invalidateQueries();

  const openAdd = (p?: Preset) => {
    setEditing(null);
    setDraft(p ? draftFrom(p) : emptyDraft);
    setFormOpen(true);
  };

  const openEdit = (item: MaintenanceRow) => {
    setEditing(item);

    setDraft({
      name: item.name,
      intervalKm: item.intervalKm > 0 ? String(item.intervalKm) : "",
      intervalDays: item.intervalDays != null ? String(item.intervalDays) : "",
    });

    setFormOpen(true);
  };

  const submit = async (v: FormValue) => {
    if (editing) {
      await updateMaintenance(editing.id, v);
    } else {
      await addMaintenance(v);
    }

    LayoutAnimation.configureNext(layoutTransition);

    setFormOpen(false);
    setExpandedId(null);
    reload();

    show({
      message: editing ? "Tarea actualizada" : "Tarea agregada",
    });
  };

  const remove = (item: MaintenanceRow) =>
    dlg.confirm({
      title: "Eliminar tarea",
      message: item.name,
      confirmLabel: "Eliminar",
      danger: true,
      onConfirm: async () => {
        const snapshot = { ...item };

        await deleteMaintenance(item.id);

        if (expandedId === item.id) {
          setExpandedId(null);
        }
        LayoutAnimation.configureNext(layoutTransition);
        reload();

        show({
          message: "Tarea eliminada",
          actionLabel: "Deshacer",
          onAction: async () => {
            await restoreMaintenance(snapshot);
            reload();
          },
        });
      },
    });

  const stats = items.reduce(
    (acc, item) => {
      const d = dueInfo(item, odo, kmRate, now);

      if (d.over) acc.over++;
      else if (d.soon) acc.soon++;
      else acc.ok++;

      return acc;
    },
    { ok: 0, soon: 0, over: 0 },
  );

  const toggleExpanded = (id: number) => {
    LayoutAnimation.configureNext(layoutTransition);
    setExpandedId((current) => (current === id ? null : id));
  };

  const renderItem = ({ item }: { item: MaintenanceRow }) => {
    const d = dueInfo(item, odo, kmRate, now);
    const expanded = expandedId === item.id;

    const status = d.over ? "VENCIDO" : d.soon ? "PRÓXIMO" : "AL DÍA";

    const statusColor = d.over ? colors.crit : d.soon ? colors.warn : colors.ok;

    return (
      <View style={styles.taskContainer}>
        <Pressable
          onPress={() => toggleExpanded(item.id)}
          style={({ pressed }) => [
            styles.taskHeader,
            expanded && styles.taskHeaderExpanded,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ expanded }}>
          <View style={styles.taskMain}>
            <View style={styles.taskTitleRow}>
              <View
                style={[styles.statusDot, { backgroundColor: statusColor }]}
              />
              <Text style={styles.taskName} numberOfLines={1}>
                {item.name}
              </Text>
            </View>

            <Text style={styles.taskDetail} numberOfLines={1}>
              {d.detail || "Sin información de vencimiento"}
            </Text>
          </View>

          <View style={styles.taskRight}>
            <Text style={[styles.statusLabel, { color: statusColor }]}>
              {status}
            </Text>

            <Text style={styles.chevron}>{expanded ? "⌃" : "⌄"}</Text>
          </View>
        </Pressable>

        <View style={styles.taskProgress}>
          <ProgressBar pct={d.pct} color={statusColor} />
        </View>

        {expanded && (
          <AnimatedDetails>
            <View style={styles.taskExpanded}>
              <View style={styles.detailDivider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Intervalo</Text>
                <Text style={styles.detailValue}>
                  {[
                    item.intervalKm > 0 ? `${item.intervalKm} km` : null,
                    item.intervalDays != null
                      ? `${item.intervalDays} días`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" / ")}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Último mantenimiento</Text>
                <Text style={styles.detailValue}>
                  {item.lastDoneAt != null
                    ? formatDate(item.lastDoneAt)
                    : "Sin registro"}
                </Text>
              </View>

              {d.eta != null && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Fecha estimada</Text>
                  <Text style={styles.detailValue}>{formatDate(d.eta)}</Text>
                </View>
              )}

              {d.eta == null && item.intervalKm > 0 && kmRate <= 0 && (
                <Text style={styles.noEstimate}>
                  Sin datos de uso para estimar la fecha.
                </Text>
              )}

              <View style={styles.actions}>
                <View style={styles.primaryAction}>
                  <Btn
                    label="Marcar como hecho"
                    kind="soft"
                    size="sm"
                    onPress={async () => {
                      await markDone(item.id);
                      setExpandedId(null);
                      reload();
                      show({ message: "Mantenimiento registrado" });
                    }}
                  />
                </View>

                <View style={styles.secondaryActions}>
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => openEdit(item)}>
                    <Text style={styles.actionText}>Editar</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionButton}
                    onPress={() => remove(item)}>
                    <Text style={styles.deleteText}>Eliminar</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </AnimatedDetails>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Animated.View
        style={[
          styles.listEntrance,
          {
            opacity: screenOpacity,
            transform: [{ translateY: screenTranslate }],
          },
        ]}>
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          style={styles.screen}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.header}>
              <View style={styles.metrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>ODÓMETRO</Text>
                  <View style={styles.metricValueRow}>
                    <Text style={styles.metricValue}>{odo.toFixed(1)}</Text>
                    <Text style={styles.metricUnit}>KM</Text>
                  </View>
                </View>

                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>USO PROMEDIO</Text>
                  <View style={styles.metricValueRow}>
                    <Text style={styles.metricValue}>{kmRate.toFixed(1)}</Text>
                    <Text style={styles.metricUnit}>KM / DÍA</Text>
                  </View>
                </View>
              </View>

              <View style={styles.statusSection}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>ESTADO GENERAL</Text>
                  <Text style={styles.totalTasks}>{items.length} TAREAS</Text>
                </View>

                <View style={styles.statusSummary}>
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryNumber, { color: colors.ok }]}>
                      {String(stats.ok).padStart(2, "0")}
                    </Text>
                    <Text style={styles.summaryLabel}>Al día</Text>
                  </View>

                  <View style={styles.summaryItem}>
                    <Text
                      style={[styles.summaryNumber, { color: colors.warn }]}>
                      {String(stats.soon).padStart(2, "0")}
                    </Text>
                    <Text style={styles.summaryLabel}>Próximos</Text>
                  </View>

                  <View style={styles.summaryItem}>
                    <Text
                      style={[styles.summaryNumber, { color: colors.crit }]}>
                      {String(stats.over).padStart(2, "0")}
                    </Text>
                    <Text style={styles.summaryLabel}>Vencidos</Text>
                  </View>
                </View>
              </View>

              <View style={styles.listHeading}>
                <Text style={styles.sectionTitle}>TAREAS DE MANTENIMIENTO</Text>
                <Text style={styles.listHint}>
                  Selecciona para ver detalles
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <EmptyState text="Todavía no tienes tareas de mantenimiento. Agrega una para comenzar." />
          }
          ListFooterComponent={
            <View style={styles.footer}>
              <Pressable
                style={({ pressed }) => [
                  styles.addButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => openAdd()}>
                <Text style={styles.addIcon}>+</Text>
                <Text style={styles.addButtonText}>AGREGAR MANTENIMIENTO</Text>
              </Pressable>

              <Text style={styles.presetsTitle}>ACCESOS RÁPIDOS</Text>

              <View style={styles.presets}>
                {PRESETS.map((preset) => (
                  <Chip
                    key={preset.name}
                    label={preset.name}
                    onPress={() => openAdd(preset)}
                  />
                ))}
              </View>
            </View>
          }
        />
      </Animated.View>
      <TaskFormModal
        visible={formOpen}
        title={editing ? "Editar tarea" : "Nueva tarea"}
        confirmLabel={editing ? "Guardar cambios" : "Agregar"}
        initial={draft}
        onCancel={() => setFormOpen(false)}
        onConfirm={submit}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  listEntrance: {
    flex: 1,
  },

  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },

  content: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    gap: space.sm,
  },

  header: {
    gap: space.lg,
    marginBottom: space.md,
  },

  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  title: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  subtitle: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 4,
  },

  metrics: {
    flexDirection: "row",
    gap: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },

  metric: {
    flex: 1,
    gap: 5,
  },

  metricLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },

  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },

  metricValue: {
    color: colors.text,
    fontSize: 27,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  metricUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
  },

  statusSection: {
    paddingVertical: space.sm,
    gap: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },

  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
  },

  totalTasks: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
  },

  statusSummary: {
    flexDirection: "row",
    justifyContent: "space-around",
  },

  summaryItem: {
    alignItems: "center",
    gap: 3,
  },

  summaryNumber: {
    fontSize: 25,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  summaryLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "600",
  },

  listHeading: {
    gap: 4,
    marginTop: space.xs,
  },

  listHint: {
    color: colors.muted,
    fontSize: 11,
  },

  taskContainer: {
    backgroundColor: "transparent",
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
    overflow: "hidden",
  },

  taskHeader: {
    minHeight: 66,
    paddingHorizontal: space.xs,
    paddingVertical: space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  taskHeaderExpanded: {
    paddingBottom: space.xs,
  },

  pressed: {
    opacity: 0.7,
  },

  taskMain: {
    flex: 1,
    gap: 5,
  },

  taskTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 10,
  },

  taskName: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },

  taskDetail: {
    color: colors.muted,
    fontSize: 11,
    marginLeft: 15,
  },

  taskRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  statusLabel: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.4,
  },

  chevron: {
    color: colors.muted,
    fontSize: 20,
    fontWeight: "600",
    width: 18,
    textAlign: "center",
  },

  taskProgress: {
    paddingHorizontal: space.xs,
    paddingBottom: space.sm,
  },

  progressTrack: {
    height: 3,
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 999,
  },

  taskExpanded: {
    paddingHorizontal: space.xs,
    paddingTop: space.sm,
    paddingBottom: space.md,
    gap: space.sm,
  },

  detailDivider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
    marginBottom: 3,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },

  detailLabel: {
    color: colors.muted,
    fontSize: 11,
  },

  detailValue: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "right",
    flexShrink: 1,
  },

  noEstimate: {
    color: colors.muted,
    fontSize: 10,
  },

  actions: {
    gap: space.sm,
    marginTop: space.xs,
  },

  primaryAction: {
    width: "100%",
  },

  secondaryActions: {
    flexDirection: "row",
    gap: space.sm,
  },

  actionButton: {
    flex: 1,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
  },

  actionText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
  },

  deleteText: {
    color: colors.crit,
    fontSize: 11,
    fontWeight: "700",
  },

  footer: {
    gap: space.md,
    marginTop: space.lg,
  },

  addButton: {
    minHeight: 50,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },

  addIcon: {
    color: colors.background,
    fontSize: 24,
    fontWeight: "600",
    lineHeight: 27,
  },

  addButtonText: {
    color: colors.background,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.6,
  },

  presetsTitle: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },

  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },
});

const modal = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
  },

  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: space.lg,
  },

  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },

  eyebrow: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "900",
    marginBottom: space.sm,
  },

  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: space.xs,
  },

  input: {
    color: colors.text,
    fontSize: 16,
    borderBottomWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingVertical: 8,
  },

  error: {
    color: colors.crit,
    fontSize: 12,
  },
});
