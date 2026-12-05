import {
  saveSetting,
  type StoredBattery,
} from "@/data/repositories/settingsRepo";
import type { BasicInfo } from "@/domain/bms/parse";

/** Vincula (o desvincula con `null`) un BMS al perfil. */
export const linkBms = (deviceId: string | null, deviceName: string | null) =>
  Promise.all([
    saveSetting("bmsDeviceId", deviceId),
    saveSetting("bmsDeviceName", deviceName),
  ]);

export const setBmsEnabled = (enabled: boolean) =>
  saveSetting("bmsEnabled", enabled);

export const setBmsUseForRange = (enabled: boolean) =>
  saveSetting("bmsUseForRange", enabled);

/** Guarda la última lectura del BMS. No se conserva histórico. */
export const saveBattery = (info: BasicInfo) =>
  saveSetting("bmsLastReading", {
    soc: info.soc,
    voltageMv: info.voltageMv,
    currentMa: info.currentMa,
    remainingCapacityAh: info.remainingCapacityAh,
    nominalCapacityAh: info.nominalCapacityAh,
    cycles: info.cycles,
    cellCount: info.cellCount,
    ntcCount: info.ntcCount,
    tempMaxC: info.tempMaxC,
    tempMinC: info.tempMinC,
    protection: info.protection,
    charging: info.charging,
    discharging: info.discharging,
    at: Date.now(),
  } satisfies StoredBattery);

/** Desvincula el BMS y descarta la última lectura guardada. */
export const clearBms = async () => {
  await Promise.all([
    saveSetting("bmsDeviceId", null),
    saveSetting("bmsDeviceName", null),
    saveSetting("bmsLastReading", null),
  ]);
};
