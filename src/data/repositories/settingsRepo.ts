import { db } from "@/data/db/client";
import { settings } from "@/data/db/schema";
import type { BasicInfo } from "@/domain/bms/parse";
import { DEFAULT_STATE, type ModelState } from "@/domain/consumption";

/** Marcha con su velocidad típica. */
export type Gear = { name: string; speedKmh: number };
/** Preset de peso: `kg` es la CARGA ÚTIL (ocupantes + carga, sin el vehículo). */
export type WeightPreset = { label: string; kg: number };

/** Etiqueta de un preset con su carga útil, p. ej. «Solo · 75 kg». */
export const weightPresetLabel = (w: WeightPreset) =>
  `${w.label} · ${Math.round(w.kg)} kg`;

const DEFAULT_RIDER_KG = 75;
/** Carga extra (equipaje) del preset «Con carga» (kg). */
const CARGO_EXTRA_KG = 40;

/**
 * Deriva los presets de peso (CARGA ÚTIL: ocupantes + carga, SIN el vehículo)
 * a partir de la ficha. La moto no rueda sola, así que siempre va al menos el
 * conductor:
 *   Solo        = conductor
 *   2 personas  = conductor + 1 pasajero
 *   Con carga   = conductor + 1 pasajero + carga extra
 * Si la ficha está incompleta (valores en 0) se usan valores por defecto
 * razonables.
 */
export function deriveWeightPresets(f: {
  riderKg: number;
  paxKg: number;
}): WeightPreset[] {
  const rider = f.riderKg > 0 ? f.riderKg : DEFAULT_RIDER_KG;
  const pax = f.paxKg > 0 ? f.paxKg : rider;
  return [
    { label: "Solo", kg: rider },
    { label: "2 personas", kg: rider + pax },
    { label: "Con carga", kg: rider + pax + CARGO_EXTRA_KG },
  ];
}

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
  /** Peso del conductor (kg). */
  riderKg: number;
  /** Peso de un pasajero (kg). */
  paxKg: number;
  /** Batería: voltaje nominal (V). 0 = desconocido. */
  batteryVoltage: number;
  /** Batería: capacidad (Ah). 0 = desconocido. */
  batteryAh: number;
  /** Motor: potencia (W). 0 = desconocido. */
  motorW: number;
  /** Velocidad máxima del vehículo (km/h). 0 = desconocido. */
  topSpeedKmh: number;
  /** Marchas configuradas. */
  gears: Gear[];
  /** Presets de peso. */
  weightPresets: WeightPreset[];
  /** Índice de la marcha seleccionada en Inicio. */
  selectedGear: number;
  /** Índice del peso seleccionado en Inicio. */
  selectedWeight: number;
  /** Estado del modelo de autonomía (coeficientes + correcciones). */
  rangeModel: ModelState;
  /** Odómetro real del vehículo (km totales que marca la moto). 0 = sin dato. */
  odometerKm: number;
  /** Instante en que se actualizó el odómetro (o null). */
  odometerAt: number | null;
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
  riderKg: 75,
  paxKg: 75,
  batteryVoltage: 0,
  batteryAh: 0,
  motorW: 0,
  topSpeedKmh: 0,
  gears: [
    { name: "1ª", speedKmh: 15 },
    { name: "2ª", speedKmh: 25 },
    { name: "3ª", speedKmh: 38 },
  ],
  weightPresets: deriveWeightPresets({
    riderKg: 75,
    paxKg: 75,
  }),
  selectedGear: 0,
  selectedWeight: 0,
  rangeModel: DEFAULT_STATE,
  odometerKm: 0,
  odometerAt: null,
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
  const merged: AppSettings = { ...DEFAULTS, ...(m as Partial<AppSettings>) };
  // Los presets de peso se derivan siempre de la ficha como CARGA ÚTIL
  // (ocupantes + carga, sin la tara): así reflejan lo que realmente se lleva
  // encima y no el peso del vehículo.
  merged.weightPresets = deriveWeightPresets(merged);
  return merged;
}

export async function saveSetting(key: string, value: unknown) {
  const v = JSON.stringify(value);
  await db
    .insert(settings)
    .values({ key, value: v })
    .onConflictDoUpdate({ target: settings.key, set: { value: v } });
}
