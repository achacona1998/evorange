import { usableRange } from "./range";

/** Condiciones de uso de un viaje. */
export type Conditions = { speedKmh: number; weightKg: number };

/** Parámetros del modelo físico (base). */
export type ModelParams = {
  /** Fracción del consumo atribuible al arrastre (velocidad). */
  beta: number;
  /** Fracción del consumo atribuible al peso (rodadura). */
  gamma: number;
  /** Condiciones de referencia (las de la Prueba de autonomía). */
  ref: Conditions;
};

/** Estado persistible del modelo: parámetros + correcciones empíricas por banda. */
export type ModelState = ModelParams & {
  corrections: Record<string, number>;
};

export const DEFAULT_STATE: ModelState = {
  beta: 0.3,
  gamma: 0.4,
  ref: { speedKmh: 25, weightKg: 75 },
  corrections: {},
};

/**
 * Consumo relativo a la referencia (k(v,m)/k₀).
 * Crece con el cuadrado de la velocidad y linealmente con el peso.
 * Acotado a un mínimo de 0.1 para no disparar la autonomía.
 */
export function consumptionRatio(p: ModelParams, c: Conditions): number {
  const v = Math.max(c.speedKmh, 1);
  const v0 = Math.max(p.ref.speedKmh, 1);
  const m = Math.max(c.weightKg, 1);
  const m0 = Math.max(p.ref.weightKg, 1);
  const r = 1 + p.beta * ((v / v0) ** 2 - 1) + p.gamma * (m / m0 - 1);
  return Math.max(r, 0.1);
}

/** Autonomía total (km) bajo condiciones c, dada la autonomía medida. */
export const rangeAt = (
  p: ModelParams,
  c: Conditions,
  rangeKm: number,
): number => rangeKm / consumptionRatio(p, c);

/** Autonomía útil (con reserva) bajo condiciones c. */
export const usableAt = (
  p: ModelParams,
  c: Conditions,
  rangeKm: number,
  reserve: number,
): number => usableRange(rangeAt(p, c, rangeKm), reserve);

/** Km restantes bajo condiciones c tras recorrer kmSinceCharge. */
export const remainingAt = (
  p: ModelParams,
  c: Conditions,
  rangeKm: number,
  reserve: number,
  kmSinceCharge: number,
): number => Math.max(0, usableAt(p, c, rangeKm, reserve) - kmSinceCharge);

/** Clave de banda combinada (velocidad 10 km/h × peso 25 kg). */
export function bandKey(c: Conditions): string {
  const v = Math.max(0, Math.round(c.speedKmh / 10) * 10);
  const m = Math.max(0, Math.round(c.weightKg / 25) * 25);
  return `v${v}_m${m}`;
}

/** Autonomía con corrección empírica de la banda correspondiente. */
export function correctedRange(
  state: ModelState,
  c: Conditions,
  rangeKm: number,
): number {
  const base = rangeAt(state, c, rangeKm);
  const f = state.corrections[bandKey(c)] ?? 1;
  return base * f;
}

/** Actualiza la corrección de banda con una muestra observada (EMA). */
export function nextCorrections(
  state: ModelState,
  rangeKm: number,
  sample: { c: Conditions; rangeObserved: number },
  alpha = 0.3,
): Record<string, number> {
  const predicted = rangeAt(state, sample.c, rangeKm);
  if (predicted <= 0 || sample.rangeObserved <= 0) return state.corrections;
  const ratio = sample.rangeObserved / predicted;
  const key = bandKey(sample.c);
  const prev = state.corrections[key] ?? 1;
  return { ...state.corrections, [key]: (1 - alpha) * prev + alpha * ratio };
}

/**
 * Deriva los parámetros base. β se afina con la velocidad máxima del vehículo
 * (más velocidad ⇒ más arrastre relativo) dentro de un rango acotado; sin spec
 * de velocidad se usa el valor por defecto.
 */
export function resolveParams(
  topSpeedKmh: number,
  ref: Conditions,
): ModelParams {
  const beta =
    topSpeedKmh > 0
      ? Math.min(0.45, Math.max(0.15, 0.2 + topSpeedKmh / 250))
      : DEFAULT_STATE.beta;
  return { beta, gamma: DEFAULT_STATE.gamma, ref };
}
