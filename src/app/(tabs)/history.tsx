import React from "react";
import {
  View,
  Text,
  SectionList,
  Pressable,
  Alert,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import type { InferSelectModel } from "drizzle-orm";
import { SymbolView } from "expo-symbols";
import { Card, Muted, IconButton, s } from "@/ui/components";
import { colors, space } from "@/ui/theme";
import { formatDateTime } from "@/ui/format";
import { Skeleton } from "@/ui/Skeleton";
import { useSnackbar } from "@/ui/Snackbar";
import { useCharges, useTrips, useRefresh } from "@/state/queries";
import {
  deleteTrip,
  deleteCharge,
  restoreTrip,
  restoreCharge,
} from "@/data/repositories/chargeRepo";
import { charges as chargesTable, trips as tripsTable } from "@/data/db/schema";

type Charge = InferSelectModel<typeof chargesTable>;
type Trip = InferSelectModel<typeof tripsTable>;

const d = formatDateTime;

export default function History() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: trips = [] } = useTrips();
  const refresh = useRefresh();
  const { show } = useSnackbar();
  const sections = charges.map((c) => ({
    charge: c,
    data: trips.filter((t) => t.chargeId === c.id),
  }));

  const onDeleteTrip = (t: Trip) => {
    const prevKm = charges.find((c) => c.id === t.chargeId)?.kmTotal ?? 0;
    Alert.alert("Borrar viaje", "Se restarán sus km de la carga. ¿Continuar?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: async () => {
          const snapshot: Trip = { ...t };
          await deleteTrip(t.id);
          refresh();
          show({
            message: "Viaje borrado",
            actionLabel: "Deshacer",
            onAction: async () => {
              await restoreTrip(snapshot, prevKm);
              refresh();
            },
          });
        },
      },
    ]);
  };

  const onDeleteCharge = (c: Charge) => {
    Alert.alert("Borrar carga", "Se borrarán también sus viajes. ¿Continuar?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: async () => {
          const snapshot: Charge = { ...c };
          const chargeTrips: Trip[] = trips
            .filter((t) => t.chargeId === c.id)
            .map((t) => ({ ...t }));
          await deleteCharge(c.id);
          refresh();
          show({
            message: "Carga borrada",
            actionLabel: "Deshacer",
            onAction: async () => {
              await restoreCharge(snapshot, chargeTrips);
              refresh();
            },
          });
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <View style={s.screen}>
        <Skeleton height={22} width="60%" />
        <Skeleton height={64} />
        <Skeleton height={64} />
        <Skeleton height={64} />
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(t) => String(t.id)}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: 24, gap: space.xs }}
        ListEmptyComponent={
          <Card>
            <Muted>Aún no hay cargas registradas.</Muted>
          </Card>
        }
        renderSectionHeader={({ section }) => (
          <View style={h.sectionHeader}>
            <View style={{ flex: 1 }}>
              <Text style={h.sectionTitle}>{d(section.charge.startedAt)}</Text>
              <Muted>
                {section.charge.kmTotal.toFixed(1)} km ·{" "}
                {section.data.length === 1
                  ? "1 viaje"
                  : section.data.length + " viajes"}
              </Muted>
            </View>
            <IconButton
              ios="trash"
              android="delete"
              label="Borrar carga"
              color={colors.crit}
              onPress={() => onDeleteCharge(section.charge)}
            />
          </View>
        )}
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? (
            <Card>
              <Muted>Sin viajes en esta carga.</Muted>
            </Card>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Viaje de ${item.distanceKm.toFixed(2)} km, ${d(item.startedAt)}`}
            onPress={() =>
              router.push({
                pathname: "/trip-edit",
                params: { id: String(item.id) },
              })
            }
          >
            <Card>
              <View style={s.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={s.text}>{item.distanceKm.toFixed(2)} km</Text>
                  <Muted>
                    {d(item.startedAt)}
                    {item.edited ? "  (editado)" : ""}
                  </Muted>
                </View>
                {/* Chevron: señala que la fila abre el editor. */}
                <SymbolView
                  name={{
                    ios: "chevron.right",
                    android: "chevron_right",
                    web: "chevron_right",
                  }}
                  tintColor={colors.muted}
                  size={18}
                />
                <IconButton
                  ios="trash"
                  android="delete"
                  label="Borrar viaje"
                  color={colors.crit}
                  onPress={() => onDeleteTrip(item)}
                />
              </View>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

const h = StyleSheet.create({
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    marginTop: space.md,
    marginBottom: space.xs,
  },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
});
