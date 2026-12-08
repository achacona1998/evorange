/** km acumulados por banda de velocidad, con clave en km/h ("0","10",…,"50"). */
export type SpeedBands = Record<string, number>;

/** Banda (km/h) de una velocidad, en bloques de 10 y saturada en 50. */
export const bandOf = (kmh: number): string =>
  String(Math.min(50, Math.max(0, Math.floor(kmh / 10) * 10)));

/** Suma km a la banda de `kmh` (inmutable). */
export function addBand(
  bands: SpeedBands,
  kmh: number | null,
  km: number,
): SpeedBands {
  if (kmh == null || km <= 0) return bands;
  const k = bandOf(kmh);
  return { ...bands, [k]: (bands[k] ?? 0) + km };
}

/** Convierte el texto persistido en `trips.speedBands` a un objeto. */
export function parseBands(s: string | null): SpeedBands {
  if (!s) return {};
  try {
    const v = JSON.parse(s) as unknown;
    return typeof v === "object" && v !== null ? (v as SpeedBands) : {};
  } catch {
    return {};
  }
}
