export const usableRange = (rangeKm: number, reserve: number) =>
  rangeKm * (1 - reserve);

export const remainingKm = (
  rangeKm: number,
  reserve: number,
  kmSinceCharge: number,
) => Math.max(0, usableRange(rangeKm, reserve) - kmSinceCharge);

/** fractionUsed: 0..1 según las barras restantes que indica el usuario. */
export const updateRange = (
  current: number,
  kmCycle: number,
  fractionUsed: number,
  alpha = 0.3,
) => {
  if (fractionUsed < 0.2) return current;
  const measured = kmCycle / fractionUsed;
  return (1 - alpha) * current + alpha * measured;
};
