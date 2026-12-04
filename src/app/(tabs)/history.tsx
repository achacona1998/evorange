import React from "react";
import { View, Text, SectionList, Pressable } from "react-native";
import { router } from "expo-router";
import { Card, Muted, s } from "@/ui/components";
import { Skeleton } from "@/ui/Skeleton";
import { useCharges, useTrips } from "@/state/queries";

const d = (t: number) => new Date(t).toLocaleString("es");

export default function History() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: trips = [] } = useTrips();
  const sections = charges.map((c) => ({
    title: "Carga " + d(c.startedAt) + " · " + c.kmTotal.toFixed(1) + " km",
    data: trips.filter((t) => t.chargeId === c.id),
  }));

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
          <Text style={[s.text, { marginTop: 12 }]}>{section.title}</Text>
        )}
        renderItem={({ item }) => (
          // CORRECCION: cada viaje abre la pantalla de edición.
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/trip-edit",
                params: { id: String(item.id) },
              })
            }>
            <Card>
              <Text style={s.text}>{item.distanceKm.toFixed(2)} km</Text>
              <Muted>
                {d(item.startedAt)}
                {item.edited ? "  (editado)" : ""}
              </Muted>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}
