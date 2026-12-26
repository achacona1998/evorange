import React, { useEffect, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Btn, Card, Chip, EmptyState, Muted, s } from "@/ui/components";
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

// Tareas típicas para agregar de un toque. `0` km o `null` días = ese límite no
// se controla.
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

type Draft = { name: string; intervalKm: string; intervalDays: string };
type Preset = (typeof PRESETS)[number];

const emptyDraft: Draft = { name: "", intervalKm: "", intervalDays: "" };

const draftFrom = (p: Preset): Draft => ({
  name: p.name,
  intervalKm: p.intervalKm > 0 ? String(p.intervalKm) : "",
  intervalDays: p.intervalDays != null ? String(p.intervalDays) : "",
});

/** Progreso y estado de una tarea frente al odómetro actual y la fecha. */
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
  if (kmLeft != null)
    parts.push(
      kmLeft <= 0
        ? "vencido hace " + Math.abs(kmLeft).toFixed(0) + " km"
        : "faltan " + kmLeft.toFixed(0) + " km",
    );
  if (dayLeft != null)
    parts.push(
      dayLeft <= 0
        ? "vencido hace " + Math.abs(dayLeft).toFixed(0) + " días"
        : "faltan " + Math.ceil(dayLeft) + " días",
    );

  // Fecha estimada: el más próximo entre km (según el ritmo de uso) y tiempo.
  let etaDays: number | null = null;
  if (kmLeft != null && kmLeft > 0 && kmRate > 0) etaDays = kmLeft / kmRate;
  if (dayLeft != null && dayLeft > 0)
    etaDays = etaDays == null ? dayLeft : Math.min(etaDays, dayLeft);
  const eta = etaDays != null && etaDays > 0 ? now + etaDays * DAY_MS : null;

  return {
    pct,
    over,
    color: over ? colors.crit : soon ? colors.warn : colors.ok,
    detail: parts.join(" · "),
    eta,
  };
}

/** Barra de progreso hacia el próximo mantenimiento. */
function Bar({ pct, color }: { pct: number; color: string }) {
  const w = Math.min(100, Math.max(0, pct * 100));
  return (
    <View style={bar.track}>
      <View style={[bar.fill, { width: `${w}%`, backgroundColor: color }]} />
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
    if (!name.trim()) return setError("Escribe el nombre de la tarea.");
    if (intervalKm <= 0 && intervalDays == null)
      return setError("Indica cada cuántos km o cada cuántos días.");
    onConfirm({ name: name.trim(), intervalKm, intervalDays });
  };

  return (
    <KeyboardAvoidingView style={modal.backdrop} behavior="padding">
      <ScrollView
        contentContainerStyle={modal.scroll}
        keyboardShouldPersistTaps="handled">
        <View style={modal.card}>
          <Text style={modal.title}>{title}</Text>
          <Text style={s.text}>Tarea</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ej. presión de llantas"
            placeholderTextColor={colors.muted}
            style={modal.input}
          />
          <Text style={s.text}>Cada cuántos km (0 = sin límite por km)</Text>
          <TextInput
            value={km}
            onChangeText={setKm}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.muted}
            style={modal.input}
          />
          <Text style={s.text}>
            Cada cuántos días (0 = sin límite por tiempo)
          </Text>
          <TextInput
            value={days}
            onChangeText={setDays}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.muted}
            style={modal.input}
          />
          {error ? <Text style={{ color: colors.crit }}>{error}</Text> : null}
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

export default function Maintenance() {
  const insets = useSafeAreaInsets();
  const q = useQueryClient();
  const { show } = useSnackbar();
  const dlg = useDialog();
  const { data: items = [] } = useQuery({
    queryKey: ["maint"],
    queryFn: listMaintenance,
  });
  const { data: odo = 0 } = useQuery({ queryKey: ["odo"], queryFn: totalKm });
  const { data: kmRate = 0 } = useQuery({
    queryKey: ["maintRate"],
    queryFn: () => kmPerDay(30),
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRow | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  // Reloj para recalcular vencimientos y fechas estimadas sin usar Date.now()
  // directamente en el render.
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
    if (editing) await updateMaintenance(editing.id, v);
    else await addMaintenance(v);
    setFormOpen(false);
    reload();
    show({ message: editing ? "Tarea actualizada" : "Tarea agregada" });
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

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        style={s.screen}
        contentContainerStyle={{ gap: 8, paddingBottom: insets.bottom + 16 }}
        ListHeaderComponent={
          <>
            <Card>
              <Text style={s.text}>¿Para qué sirve?</Text>
              <Muted>
                Lleva el mantenimiento del vehículo para no olvidar ninguna
                revisión. Cada tarea se controla por kilómetros, por tiempo o
                por ambos, y la app te avisa de lo que toca según el uso real
                con el odómetro total y la fecha estimada.
              </Muted>
            </Card>
            <Muted>Odómetro total registrado: {odo.toFixed(1)} km</Muted>
            <Muted>Uso reciente: {kmRate.toFixed(1)} km/día</Muted>
          </>
        }
        ListEmptyComponent={
          <EmptyState text="No hay tareas de mantenimiento. Agrega una abajo." />
        }
        renderItem={({ item }) => {
          const d = dueInfo(item, odo, kmRate, now);
          return (
            <Card>
              <Text style={[s.text, { fontWeight: "700" }]}>{item.name}</Text>
              <Bar pct={d.pct} color={d.color} />
              <Muted>
                {d.over ? "Vencido: " : "Próximo: "}
                {d.detail}
              </Muted>
              {d.eta ? (
                <Muted>Fecha estimada: {formatDate(d.eta)}</Muted>
              ) : item.intervalKm > 0 && kmRate <= 0 ? (
                <Muted>Fecha estimada: sin datos de uso todavía.</Muted>
              ) : null}
              {item.lastDoneAt != null ? (
                <Muted>Última vez: {formatDate(item.lastDoneAt)}</Muted>
              ) : null}
              <Btn
                label="Marcar como hecho"
                kind="soft"
                onPress={async () => {
                  await markDone(item.id);
                  reload();
                }}
              />
              <View style={{ flexDirection: "row", gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Btn
                    label="Editar"
                    kind="ghost"
                    size="sm"
                    onPress={() => openEdit(item)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Btn
                    label="Eliminar"
                    kind="ghost"
                    size="sm"
                    onPress={() => remove(item)}
                  />
                </View>
              </View>
            </Card>
          );
        }}
        ListFooterComponent={
          <View style={{ gap: space.sm, marginTop: space.sm }}>
            <Text style={s.sectionTitle}>Agregar tarea</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {PRESETS.map((p) => (
                <Chip key={p.name} label={p.name} onPress={() => openAdd(p)} />
              ))}
            </View>
            <Btn label="Nueva tarea" kind="soft" onPress={() => openAdd()} />
          </View>
        }
      />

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

const bar = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 999 },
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
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: space.xs,
  },
  input: {
    color: colors.text,
    fontSize: 18,
    borderBottomWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingVertical: 4,
  },
});
