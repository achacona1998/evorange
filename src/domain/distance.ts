export type Fix = {
  ts: number;
  lat: number;
  lon: number;
  acc: number | null;
  speed: number | null;
};
export type FilterCfg = {
  maxAccM: number;
  maxSpeedKmh: number;
  maxGapMs: number;
};
export const defaultFilter: FilterCfg = {
  maxAccM: 25,
  maxSpeedKmh: 120,
  maxGapMs: 10 * 60_000,
};

export const haversineKm = (a: Fix, b: Fix): number => {
  const R = 6371,
    rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat),
    dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/** Km a sumar entre dos puntos, o 0 si el punto no es fiable. */
export const segmentKm = (
  prev: Fix | null,
  cur: Fix,
  cfg = defaultFilter,
): number => {
  if (!prev) return 0;
  if (cur.acc != null && cur.acc > cfg.maxAccM) return 0;
  const dtMs = cur.ts - prev.ts;
  if (dtMs <= 0) return 0;
  // CORRECCION: se descartan huecos largos (pérdida de señal) para no sumar saltos.
  if (dtMs > cfg.maxGapMs) return 0;
  const km = haversineKm(prev, cur);
  const kmh = km / (dtMs / 3_600_000);
  if (kmh > cfg.maxSpeedKmh) return 0;
  // CORRECCION: si el desplazamiento es menor que el radio de precisión del GPS,
  // es indistinguible de la deriva en reposo y no se suma.
  const noiseM = Math.max(prev.acc ?? 0, cur.acc ?? 0);
  if (km * 1000 < noiseM) return 0;
  return km;
};

/**
 * Velocidad del punto en km/h si es fiable: la precisión es buena y el valor es
 * plausible. En caso contrario devuelve null, para no disparar detecciones con
 * picos de velocidad de puntos imprecisos.
 */
export const reliableSpeedKmh = (
  fix: Fix,
  cfg = defaultFilter,
): number | null => {
  if (fix.speed == null || fix.speed < 0) return null;
  if (fix.acc != null && fix.acc > cfg.maxAccM) return null;
  const kmh = fix.speed * 3.6;
  return kmh > cfg.maxSpeedKmh ? null : kmh;
};
