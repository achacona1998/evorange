import React from "react";
import { View, Text, SectionList, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import type { InferSelectModel } from "drizzle-orm";
import { SymbolView } from "expo-symbols";

import { IconButton } from "@/ui/components";
import { colors, space, radius } from "@/ui/theme";
import { formatDateTime } from "@/ui/format";
import { Skeleton } from "@/ui/Skeleton";
import { useSnackbar } from "@/ui/Snackbar";
import { useDialog } from "@/ui/Dialog";
import { useCharges, useTrips, useRefresh } from "@/state/queries";
import {
  deleteTrip,
  deleteCharge,
  restoreTrip,
  restoreCharge,
} from "@/data/repositories/chargeRepo";
import { charges as chargesTable, trips as tripsTable } from "@/data/db/schema";
import { TabHeader, TabNavbar } from "@/ui/TabNavigation";

type Charge = InferSelectModel<typeof chargesTable>;
type Trip = InferSelectModel<typeof tripsTable>;

const d = formatDateTime;

export default function History() {
  const { data: charges = [], isLoading } = useCharges();
  const { data: trips = [] } = useTrips();

  const refresh = useRefresh();
  const { show } = useSnackbar();
  const dlg = useDialog();

  const sections = charges.map((charge) => ({
    charge,
    data: trips.filter((trip) => trip.chargeId === charge.id),
  }));

  const totalKm = charges.reduce((total, charge) => total + charge.kmTotal, 0);

  const onDeleteTrip = (t: Trip) => {
    const prevKm = charges.find((c) => c.id === t.chargeId)?.kmTotal ?? 0;

    dlg.confirm({
      title: "Borrar viaje",
      message: "Se restarán sus km de la carga. ¿Continuar?",
      confirmLabel: "Borrar",
      danger: true,
      onConfirm: async () => {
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
    });
  };

  const onDeleteCharge = (c: Charge) => {
    dlg.confirm({
      title: "Borrar carga",
      message: "Se borrarán también sus viajes. ¿Continuar?",
      confirmLabel: "Borrar",
      danger: true,
      onConfirm: async () => {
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
    });
  };

  return (
    <View style={h.screen}>
      <View style={h.headerSection}>
        <TabHeader title="HISTORIAL" />
      </View>

      <TabNavbar />

      {isLoading ? (
        <View style={h.loading}>
          <Skeleton height={12} width="42%" />
          <Skeleton height={75} />
          <Skeleton height={54} />
          <Skeleton height={54} />
          <Skeleton height={54} />
        </View>
      ) : (
        <SectionList
          style={h.list}
          sections={sections}
          keyExtractor={(item) => String(item.id)}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={h.listContent}
          ListHeaderComponent={
            <View style={h.summary}>
              <View style={h.summaryHeading}>
                <SymbolView
                  name="clock.arrow.circlepath"
                  size={15}
                  tintColor={colors.accent}
                />
                <Text style={h.eyebrow}>ACTIVIDAD REGISTRADA</Text>
              </View>

              <View style={h.summaryMetrics}>
                <View style={h.mainMetric}>
                  <Text style={h.mainValue}>{totalKm.toFixed(1)}</Text>
                  <Text style={h.mainUnit}>km</Text>
                  <Text style={h.metricLabel}>DISTANCIA TOTAL</Text>
                </View>

                <View style={h.secondaryMetrics}>
                  <View style={h.secondaryMetric}>
                    <Text style={h.secondaryValue}>{charges.length}</Text>
                    <Text style={h.secondaryLabel}>CARGAS</Text>
                  </View>

                  <View style={h.metricDivider} />

                  <View style={h.secondaryMetric}>
                    <Text style={h.secondaryValue}>{trips.length}</Text>
                    <Text style={h.secondaryLabel}>VIAJES</Text>
                  </View>
                </View>
              </View>

              <View style={h.summaryDivider} />

              <Text style={h.sectionCaption}>REGISTRO DE RECORRIDOS</Text>
            </View>
          }
          ListEmptyComponent={
            <View style={h.emptyState}>
              <View style={h.emptyIcon}>
                <SymbolView
                  name="point.topleft.down.to.point.bottomright.curvepath"
                  size={25}
                  tintColor={colors.muted}
                />
              </View>

              <Text style={h.emptyTitle}>Sin actividad registrada</Text>

              <Text style={h.emptyDescription}>
                Tus cargas y recorridos aparecerán aquí cuando comiences a
                registrar actividad.
              </Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View style={h.chargeHeader}>
              <View style={h.timeline}>
                <View style={h.timelineDot} />
                <View style={h.timelineLine} />
              </View>

              <View style={h.chargeInfo}>
                <Text style={h.chargeDate}>{d(section.charge.startedAt)}</Text>

                <View style={h.chargeDetails}>
                  <Text style={h.chargeDistance}>
                    {section.charge.kmTotal.toFixed(1)} km
                  </Text>

                  <View style={h.detailDot} />

                  <Text style={h.chargeTripCount}>
                    {section.data.length === 1
                      ? "1 viaje"
                      : `${section.data.length} viajes`}
                  </Text>
                </View>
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
              <View style={h.noTrips}>
                <Text style={h.noTripsText}>Sin viajes en esta carga.</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={h.tripRow}>
              <View style={h.tripTimeline} />

              <View style={h.tripPressable}>
                <View style={h.tripInfo}>
                  <View style={h.tripDistanceRow}>
                    <Text style={h.tripDistance}>
                      {item.distanceKm.toFixed(2)}
                    </Text>
                    <Text style={h.tripUnit}>km</Text>
                  </View>

                  <Text style={h.tripDate}>{d(item.startedAt)}</Text>
                </View>
              </View>

              <IconButton
                ios="trash"
                android="delete"
                label="Borrar viaje"
                color={colors.muted}
                onPress={() => onDeleteTrip(item)}
              />
            </View>
          )}
        />
      )}
    </View>
  );
}

const h = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: space.md + space.sm,
    paddingHorizontal: 0,
  },

  headerSection: {
    marginBottom: space.xl + space.md + 5,
  },

  loading: {
    flex: 1,
    paddingHorizontal: space.md,
    paddingTop: space.lg,
    gap: space.md,
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: space.md,
    paddingBottom: 40,
    flexGrow: 1,
  },

  // Resumen

  summary: {
    paddingTop: space.md,
    marginBottom: space.md,
  },

  summaryHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    marginBottom: space.lg,
  },

  eyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
  },

  summaryMetrics: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 82,
  },

  mainMetric: {
    flex: 1,
  },

  mainValue: {
    color: colors.text,
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: -1.5,
    fontVariant: ["tabular-nums"],
  },

  mainUnit: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
    marginTop: -3,
  },

  metricLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
    marginTop: space.sm,
  },

  secondaryMetrics: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
    paddingRight: space.xs,
  },

  secondaryMetric: {
    alignItems: "center",
    minWidth: 43,
  },

  secondaryValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  secondaryLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 3,
  },

  metricDivider: {
    width: 1,
    height: 31,
    backgroundColor: colors.surfaceBorder,
  },

  summaryDivider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
    marginTop: space.lg,
    marginBottom: space.lg,
  },

  sectionCaption: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.6,
  },

  // Cargas

  chargeHeader: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 65,
    gap: space.sm,
    marginTop: space.md,
  },

  timeline: {
    width: 15,
    alignSelf: "stretch",
    alignItems: "center",
  },

  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    marginTop: 7,
  },

  timelineLine: {
    width: 1,
    flex: 1,
    backgroundColor: colors.surfaceBorder,
    marginTop: 4,
  },

  chargeInfo: {
    flex: 1,
    justifyContent: "center",
    gap: 5,
  },

  chargeDate: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },

  chargeDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },

  chargeDistance: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  detailDot: {
    width: 3,
    height: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },

  chargeTripCount: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "600",
  },

  // Viajes

  tripRow: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 15,
    gap: space.xs,
  },

  tripTimeline: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: colors.surfaceBorder,
  },

  tripPressable: {
    flex: 1,
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: space.md,
    paddingRight: space.xs,
  },

  tripInfo: {
    flex: 1,
    gap: 5,
  },

  tripDistanceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },

  tripDistance: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  tripUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
  },

  tripDate: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "500",
  },

  noTrips: {
    paddingVertical: space.md,
    paddingLeft: 30,
  },

  noTripsText: {
    color: colors.muted,
    fontSize: 11,
    fontStyle: "italic",
  },

  // Estado vacío

  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xl,
    paddingVertical: 55,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.lg,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },

  emptyDescription: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
    marginTop: space.sm,
    maxWidth: 250,
  },
});
