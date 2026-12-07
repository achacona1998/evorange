export type MotionCfg = {
  startSpeedKmh: number;
  startDistanceM: number;
  stopSpeedKmh: number;
  stopMinutes: number;
  /** Lotes consecutivos con movimiento real necesarios para avisar. */
  promptStreak: number;
};
export const defaultMotion: MotionCfg = {
  startSpeedKmh: 6,
  startDistanceM: 150,
  stopSpeedKmh: 2,
  stopMinutes: 5,
  promptStreak: 2,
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

/** Racha de lotes con movimiento real: sube al moverse, se reinicia en reposo. */
export const nextMotionStreak = (streak: number, moving: boolean): number =>
  moving ? streak + 1 : 0;

/** Solo se avisa tras varios lotes seguidos con movimiento (evita picos aislados). */
export const shouldPromptMotion = (
  streak: number,
  cfg = defaultMotion,
): boolean => streak >= cfg.promptStreak;
