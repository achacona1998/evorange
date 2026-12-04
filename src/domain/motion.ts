export type MotionCfg = {
  startSpeedKmh: number;
  startDistanceM: number;
  stopSpeedKmh: number;
  stopMinutes: number;
};
export const defaultMotion: MotionCfg = {
  startSpeedKmh: 6,
  startDistanceM: 150,
  stopSpeedKmh: 2,
  stopMinutes: 5,
};

/** True si el muestreo indica movimiento real (velocidad alta o desplazamiento acumulado). */
export const hasStartedMotion = (
  speedKmh: number | null,
  movedM: number,
  cfg = defaultMotion,
): boolean =>
  (speedKmh != null && speedKmh >= cfg.startSpeedKmh) ||
  movedM >= cfg.startDistanceM;

export const isStill = (
  speedKmh: number | null,
  cfg = defaultMotion,
): boolean => (speedKmh == null ? true : speedKmh < cfg.stopSpeedKmh);

/** Conserva el primer instante de reposo; lo limpia al volver a moverse. */
export const nextStillSince = (
  stillSince: number | null,
  ts: number,
  speedKmh: number | null,
  cfg = defaultMotion,
): number | null => (isStill(speedKmh, cfg) ? (stillSince ?? ts) : null);

export const shouldAutoStop = (
  stillSince: number | null,
  ts: number,
  cfg = defaultMotion,
): boolean => stillSince != null && ts - stillSince >= cfg.stopMinutes * 60_000;
