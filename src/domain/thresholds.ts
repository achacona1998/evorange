export const DEFAULT_THRESHOLDS = [0.7, 0.85, 0.95];

export const crossed = (
  prevKm: number,
  newKm: number,
  usableKm: number,
  th = DEFAULT_THRESHOLDS,
) => th.filter((t) => prevKm < usableKm * t && newKm >= usableKm * t);

/** Fracción usada (0..1) a partir del SOC real (%) del BMS. */
export const usedFromSoc = (soc: number): number =>
  Math.max(0, Math.min(1, 1 - soc / 100));

/** Umbrales ya alcanzados que aún no se habían disparado en el ciclo actual. */
export const newlyCrossed = (
  fired: number[],
  used: number,
  th = DEFAULT_THRESHOLDS,
): number[] => th.filter((t) => used >= t && !fired.includes(t));
