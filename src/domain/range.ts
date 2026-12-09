export const usableRange = (rangeKm: number, reserve: number) =>
  rangeKm * (1 - reserve);

export const remainingKm = (
  rangeKm: number,
  reserve: number,
  kmSinceCharge: number,
) => Math.max(0, usableRange(rangeKm, reserve) - kmSinceCharge);

/**
 * Fracción mínima de batería que debe consumirse en el ciclo para que la
 * medición cuente. Por debajo de este valor el tramo es demasiado corto y se
 * ignora (extrapolar desde tan poca batería daría estimaciones ruidosas).
 */
export const MIN_CALIBRATION_FRACTION = 0.2;

/**
 * Actualiza la autonomía (km en las condiciones de referencia) con una medición.
 *
 * @param current      Autonomía actual en las condiciones de referencia.
 * @param kmCycleRef   Km recorridos en el ciclo, ya llevados a las condiciones
 *                     de referencia (kmCiclo × consumo relativo de la prueba).
 * @param fractionUsed Fracción de batería usada (0..1).
 *
 * El dato del usuario pesa según su fiabilidad: si la batería quedó casi
 * agotada (fracción ≈ 1) la medición manda; si se usó poca batería corrige poco
 * y se descarta por debajo del 20 %.
 */
export const updateRange = (
  current: number,
  kmCycleRef: number,
  fractionUsed: number,
) => {
  if (fractionUsed < MIN_CALIBRATION_FRACTION) return current;
  const measured = kmCycleRef / fractionUsed;
  const weight = Math.min(1, fractionUsed);
  return (1 - weight) * current + weight * measured;
};
