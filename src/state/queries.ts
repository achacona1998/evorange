import { useQuery, useQueryClient } from "@tanstack/react-query";
import { gte, sql } from "drizzle-orm";
import {
  getOpenCharge,
  getActiveTrip,
  listCalibrations,
  listCharges,
  listTrips,
} from "@/data/repositories/chargeRepo";
import { db } from "@/data/db/client";
import { trips } from "@/data/db/schema";
import { getSettings } from "@/data/repositories/settingsRepo";
import type { AppSettings } from "@/data/repositories/settingsRepo";
import { correctedRange, type Conditions } from "@/domain/consumption";
import { usableRange } from "@/domain/range";

export const useSettings = () =>
  useQuery({ queryKey: ["settings"], queryFn: getSettings });
export const useCharge = () =>
  useQuery({
    queryKey: ["charge"],
    queryFn: getOpenCharge,
    refetchInterval: 5000,
  });
export const useActiveTrip = () =>
  useQuery({
    queryKey: ["trip"],
    queryFn: getActiveTrip,
    refetchInterval: 3000,
  });
export const useCharges = () =>
  useQuery({ queryKey: ["charges"], queryFn: listCharges });
export const useTrips = () =>
  useQuery({ queryKey: ["trips"], queryFn: listTrips });
export const useCalibrations = () =>
  useQuery({ queryKey: ["calibrations"], queryFn: listCalibrations });
export const useRefresh = () => {
  const q = useQueryClient();
  return () => q.invalidateQueries();
};

/** Km que llevan sumados los viajes desde `ts` (contraste con el odómetro). */
export const useKmSince = (ts: number | null) =>
  useQuery({
    queryKey: ["kmSince", ts],
    queryFn: async () => {
      if (ts == null) return 0;
      const r = await db
        .select({ s: sql<number>`coalesce(sum(${trips.distanceKm}),0)` })
        .from(trips)
        .where(gte(trips.startedAt, ts));
      return r[0]?.s ?? 0;
    },
    enabled: ts != null,
  });

/** Estado del BMS: vinculación, activación y última lectura conocida. */
export function useBattery() {
  const { data: s } = useSettings();
  return {
    enabled: s?.bmsEnabled ?? false,
    deviceId: s?.bmsDeviceId ?? null,
    deviceName: s?.bmsDeviceName ?? null,
    useForRange: s?.bmsUseForRange ?? false,
    last: s?.bmsLastReading ?? null,
  };
}

/** Condiciones seleccionadas en Inicio (marcha y peso). */
export function conditionsFromSettings(s: AppSettings): Conditions {
  const g = s.gears[s.selectedGear] ?? s.gears[0];
  const w = s.weightPresets[s.selectedWeight] ?? s.weightPresets[0];
  return { speedKmh: g?.speedKmh || 25, weightKg: w?.kg || s.riderKg };
}

export function useRange() {
  const { data: s } = useSettings();
  const { data: c } = useCharge();
  if (!s) return null;
  const km = c?.kmTotal ?? 0;
  const cond = conditionsFromSettings(s);
  const total = correctedRange(s.rangeModel, cond, s.rangeKm);
  const usable = usableRange(total, s.reserve);
  return {
    km,
    total,
    usable,
    left: Math.max(0, usable - km),
    pct: usable > 0 ? Math.min(1, km / usable) : 1,
    cond,
  };
}
