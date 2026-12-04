import React from "react";
import { View, Text, SectionList, Pressable, Alert } from "react-native";
import { router } from "expo-router";
import type { InferSelectModel } from "drizzle-orm";
import { Card, Btn, Muted, s } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { useSnackbar } from "@/ui/Snackbar";
import { useCharges, useTrips, useRefresh } from "@/state/queries";
import { deleteTrip, deleteCharge, restoreTrip, restoreCharge } from "@/data/repositories/chargeRepo";
import { charges as chargesTable } from "@/data/db/schema";
import { trips as tripsTable } from "@/data/db/schema";

type Charge = InferSelectModel<typeof chargesTable>;
type Trip = InferSelectModel<typeof tripsTable>;

const d = (t: number) => new Date(t).toLocaleString("es");

export default function History() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: trips = [] } = useTrips();
  const refresh = useRefresh();
  const { show } = useSnackbar();
  const sections = charges.map((c) => ({
    charge: c,
    title: "Carga " + d(c.startedAt) + " · " + c.kmTotal.toFixed(1) + " km",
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
            onAction: async () => { await restoreTrip(snapshot, prevKm); refresh(); },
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
          const chargeTrips: Trip[] = trips.filter((t) => t.chargeId === c.id).map((t) => ({ ...t }));
          await deleteCharge(c.id);
          refresh();
          show({
            message: "Carga borrada",
            actionLabel: "Deshacer",
            onAction: async () => { await restoreCharge(snapshot, chargeTrips); refresh(); },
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
        contentContainerStyle={{ paddingBottom: 24 }}
        ListEmptyComponent={
          <Card>
            <Muted>Aún no hay cargas registradas.</Muted>
          </Card>
        }
        renderSectionHeader={({ section }) => (
          <View style={{ gap: 8, marginTop: 12 }}>
            <Text style={s.text}>{section.title}</Text>
            <Btn label="Borrar carga" kind="ghost" onPress={() => onDeleteCharge(section.charge)} />
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: "/trip-edit", params: { id: String(item.id) } })}>
            <Card>
              <Text style={s.text}>{item.distanceKm.toFixed(2)} km</Text>
              <Muted>
                {d(item.startedAt)}
                {item.edited ? "  (editado)" : ""}
              </Muted>
              <Btn label="Borrar viaje" kind="ghost" onPress={() => onDeleteTrip(item)} />
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}
