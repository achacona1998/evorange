import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getOpenCharge,
  getActiveTrip,
  listCalibrations,
  listCharges,
  listTrips,
} from "@/data/repositories/chargeRepo";
import { getSettings } from "@/data/repositories/settingsRepo";
import { remainingKm, usableRange } from "@/domain/range";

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

export function useRange() {
  const { data: s } = useSettings();
  const { data: c } = useCharge();
  if (!s) return null;
  const km = c?.kmTotal ?? 0;
  const usable = usableRange(s.rangeKm, s.reserve);
  return {
    km,
    usable,
    left: remainingKm(s.rangeKm, s.reserve, km),
    pct: usable > 0 ? Math.min(1, km / usable) : 1,
  };
}
