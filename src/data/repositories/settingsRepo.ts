import { db } from "@/data/db/client";
import { settings } from "@/data/db/schema";
import type { BasicInfo } from "@/domain/bms/parse";

/** Última lectura conocida del BMS, con marca de tiempo (no se guarda histórico). */
export type StoredBattery = BasicInfo & { at: number };

/** Cómo se mide la distancia recorrida de un viaje. */
export type MeasureMode = "gps" | "manual";

export type AppSettings = {
  rangeKm: number;
  reserve: number;
  thresholds: number[];
  idleDays: number;
  autoTrip: boolean;
  autoStartSpeedKmh: number;
  autoStartDistanceM: number;
  autoStopMinutes: number;
  bmsEnabled: boolean;
  bmsDeviceId: string | null;
  bmsDeviceName: string | null;
  bmsUseForRange: boolean;
  bmsLastReading: StoredBattery | null;
  /** Número total de barras del tablero de la batería (4, 5, …). */
  batteryBars: number;
  /** Marca de tiempo del último aviso de movimiento detectado (o null). */
  motionPromptAt: number | null;
  /** Marca si el onboarding inicial ya se completó. */
  onboarded: boolean;
  /** Avisos de movimiento silenciados hasta ese instante (o null). */
  motionMutedUntil: number | null;
  /** Lotes consecutivos con movimiento real (para el aviso). */
  motionStreak: number;
  /** Modo de medición de distancia: GPS o entrada manual. */
  measureMode: MeasureMode;
};
const DEFAULTS: AppSettings = {
  rangeKm: 60,
  reserve: 0.15,
  thresholds: [0.7, 0.85, 0.95],
  idleDays: 14,
  batteryBars: 4,
  autoTrip: false,
  autoStartSpeedKmh: 6,
  autoStartDistanceM: 150,
  autoStopMinutes: 5,
  bmsEnabled: false,
  bmsDeviceId: null,
  bmsDeviceName: null,
  bmsUseForRange: false,
  bmsLastReading: null,
  motionPromptAt: null,
  onboarded: false,
  motionMutedUntil: null,
  motionStreak: 0,
  measureMode: "gps",
};

export async function getSettings(): Promise<AppSettings> {
  const rows = await db.select().from(settings);
  const m: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      m[r.key] = JSON.parse(r.value);
    } catch {
      /* valor corrupto: se ignora */
    }
  }
  return { ...DEFAULTS, ...(m as Partial<AppSettings>) };
}

export async function saveSetting(key: string, value: unknown) {
  const v = JSON.stringify(value);
  await db
    .insert(settings)
    .values({ key, value: v })
    .onConflictDoUpdate({ target: settings.key, set: { value: v } });
}
