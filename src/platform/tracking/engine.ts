import { eq } from "drizzle-orm";
import type { LocationObject } from "expo-location";
import { db } from "@/data/db/client";
import { charges, trips, settings } from "@/data/db/schema";
import { segmentKm, reliableSpeedKmh, Fix } from "@/domain/distance";
import { crossed, newlyCrossed, usedFromSoc } from "@/domain/thresholds";
import { remainingKm, usableRange } from "@/domain/range";
import { addBand, parseBands } from "@/domain/speedBands";
import {
  defaultMotion,
  hasStartedMotion,
  nextMotionStreak,
  nextStillSince,
  shouldAutoStop,
  shouldPromptMotion,
} from "@/domain/motion";
import { getSettings, saveSetting } from "@/data/repositories/settingsRepo";
import { endTrip } from "@/data/repositories/chargeRepo";
import { notifyMotion, notifyThreshold } from "../notifications";

let last: Fix | null = null;
let stillSince: number | null = null;
let stillLoaded = false;
let motionStreak: number | null = null;
let motionLoaded = false;

// CORRECCION: el último punto se persiste para sobrevivir al reinicio del proceso.
async function loadLast(): Promise<Fix | null> {
  if (last) return last;
  const r = await db.select().from(settings).where(eq(settings.key, "lastFix"));
  if (!r[0]) return null;
  const f = JSON.parse(r[0].value) as Fix;
  return Date.now() - f.ts < 120_000 ? f : null;
}

// CORRECCION: el inicio de reposo también se persiste para la auto-parada.
async function loadStillSince(): Promise<number | null> {
  if (stillLoaded) return stillSince;
  const r = await db
    .select()
    .from(settings)
    .where(eq(settings.key, "stillSince"));
  stillSince = r[0] ? (JSON.parse(r[0].value) as number | null) : null;
  stillLoaded = true;
  return stillSince;
}

// CORRECCION: la racha de movimiento también se persiste para no perderla si el
// proceso se reinicia entre lotes de puntos.
async function loadMotionStreak(): Promise<number> {
  if (motionLoaded) return motionStreak ?? 0;
  const r = await db
    .select()
    .from(settings)
    .where(eq(settings.key, "motionStreak"));
  motionStreak = r[0] ? (JSON.parse(r[0].value) as number) : 0;
  motionLoaded = true;
  return motionStreak;
}

// Aviso de movimiento: no arranca el viaje solo, solo notifica. Hay un
// enfriamiento para no repetir la notificación en cada lote de puntos y un
// silencio temporal configurable desde Ajustes.
const MOTION_PROMPT_COOLDOWN_MS = 10 * 60_000;
async function promptMotion(
  lastAt: number | null,
  mutedUntil: number | null,
): Promise<boolean> {
  const now = Date.now();
  if (mutedUntil && now < mutedUntil) return false;
  if (lastAt && now - lastAt < MOTION_PROMPT_COOLDOWN_MS) return false;
  await saveSetting("motionPromptAt", now);
  await notifyMotion();
  return true;
}

export async function ingest(raw: LocationObject[]) {
  const cfg = await getSettings();
  const motionCfg = {
    startSpeedKmh: cfg.autoStartSpeedKmh,
    startDistanceM: cfg.autoStartDistanceM,
    stopSpeedKmh: defaultMotion.stopSpeedKmh,
    stopMinutes: cfg.autoStopMinutes,
    promptStreak: defaultMotion.promptStreak,
  };
  let active = await db.query.trips.findFirst({
    where: (t, { isNull }) => isNull(t.endedAt),
  });

  let prev = await loadLast();
  let add = 0;
  let vmax = active?.maxSpeedKmh ?? 0;
  let motionSpeedKmh: number | null = null;
  let lastSpeedKmh: number | null = null;
  let lastTs = Date.now();

  let bands = parseBands(active?.speedBands ?? null);
  for (const l of raw) {
    const cur: Fix = {
      ts: l.timestamp,
      lat: l.coords.latitude,
      lon: l.coords.longitude,
      acc: l.coords.accuracy,
      speed: l.coords.speed,
    };
    const seg = segmentKm(prev, cur);
    add += seg;
    prev = cur;
    // CORRECCION: solo se usa la velocidad de puntos fiables (buena precisión y
    // valor plausible) para que un pico del GPS en reposo no dispare el aviso.
    const kmh = reliableSpeedKmh(cur);
    if (kmh != null) {
      if (kmh > vmax) vmax = kmh;
      motionSpeedKmh =
        motionSpeedKmh == null ? kmh : Math.max(motionSpeedKmh, kmh);
      lastSpeedKmh = kmh;
      bands = addBand(bands, kmh, seg);
    }
    lastTs = cur.ts;
  }

  // Modo vigilancia: sin viaje activo solo se avisa al usuario. El viaje nunca
  // se crea solo; siempre lo inicia la persona desde la pantalla de Inicio.
  if (!active) {
    const moving =
      cfg.autoTrip && hasStartedMotion(motionSpeedKmh, add, motionCfg);
    const streak = nextMotionStreak(await loadMotionStreak(), moving);
    motionStreak = streak;
    await saveSetting("motionStreak", streak);
    // Solo se avisa tras varios lotes seguidos con movimiento, y nunca en reposo.
    if (shouldPromptMotion(streak)) {
      const sent = await promptMotion(cfg.motionPromptAt, cfg.motionMutedUntil);
      if (sent) {
        motionStreak = 0;
        await saveSetting("motionStreak", 0);
      }
    }
    last = prev;
    if (prev) await saveSetting("lastFix", prev);
    return;
  }

  last = prev;
  if (prev) await saveSetting("lastFix", prev);

  if (add > 0) {
    const charge = await db.query.charges.findFirst({
      where: eq(charges.id, active.chargeId),
    });
    if (charge) {
      const newKm = charge.kmTotal + add;
      await db
        .update(trips)
        .set({
          distanceKm: active.distanceKm + add,
          maxSpeedKmh: vmax,
          speedBands: JSON.stringify(bands),
        })
        .where(eq(trips.id, active.id));
      await db
        .update(charges)
        .set({ kmTotal: newKm })
        .where(eq(charges.id, charge.id));

      const usable = usableRange(cfg.rangeKm, cfg.reserve);
      const fired: number[] = JSON.parse(charge.firedThresholds);
      // Alertas por SOC real cuando el BMS está activo y hay una lectura del
      // ciclo actual; si no, se cae al cálculo por km de siempre.
      const soc =
        cfg.bmsEnabled &&
        cfg.bmsUseForRange &&
        cfg.bmsLastReading &&
        cfg.bmsLastReading.at >= charge.startedAt
          ? cfg.bmsLastReading
          : null;
      const newly = soc
        ? newlyCrossed(fired, usedFromSoc(soc.soc), cfg.thresholds)
        : crossed(charge.kmTotal, newKm, usable, cfg.thresholds).filter(
            (t) => !fired.includes(t),
          );
      for (const t of newly)
        await notifyThreshold(t, remainingKm(cfg.rangeKm, cfg.reserve, newKm));
      if (newly.length)
        await db
          .update(charges)
          .set({ firedThresholds: JSON.stringify([...fired, ...newly]) })
          .where(eq(charges.id, charge.id));
    }
  }

  // Auto-parada: cierra el viaje tras permanecer en reposo el tiempo configurado.
  if (cfg.autoTrip) {
    stillSince = nextStillSince(
      await loadStillSince(),
      lastTs,
      lastSpeedKmh,
      motionCfg,
    );
    await saveSetting("stillSince", stillSince);
    if (shouldAutoStop(stillSince, Date.now(), motionCfg)) {
      await endTrip();
      stillSince = null;
      await saveSetting("stillSince", null);
    }
  }
}

export async function resetLast() {
  last = null;
  stillSince = null;
  stillLoaded = false;
  motionStreak = 0;
  motionLoaded = false;
  await db.delete(settings).where(eq(settings.key, "lastFix"));
  await db.delete(settings).where(eq(settings.key, "stillSince"));
  await db.delete(settings).where(eq(settings.key, "motionStreak"));
}
