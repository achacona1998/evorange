export const DEFAULT_THRESHOLDS = [0.7, 0.85, 0.95];

export const crossed = (prevKm: number, newKm: number, usableKm: number, th = DEFAULT_THRESHOLDS) =>
  th.filter(t => prevKm < usableKm * t && newKm >= usableKm * t);
