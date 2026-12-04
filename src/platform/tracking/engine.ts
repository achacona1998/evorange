import { eq } from 'drizzle-orm';
import type { LocationObject } from 'expo-location';
import { db } from '@/data/db/client';
import { charges, trips, settings } from '@/data/db/schema';
import { segmentKm, Fix } from '@/domain/distance';
import { crossed } from '@/domain/thresholds';
import { remainingKm, usableRange } from '@/domain/range';
import { getSettings, saveSetting } from '@/data/repositories/settingsRepo';
import { notifyThreshold } from '../notifications';

let last: Fix | null = null;

// CORRECCION: el último punto se persiste para sobrevivir al reinicio del proceso.
async function loadLast(): Promise<Fix | null> {
  if (last) return last;
  const r = await db.select().from(settings).where(eq(settings.key, 'lastFix'));
  if (!r[0]) return null;
  const f = JSON.parse(r[0].value) as Fix;
  return Date.now() - f.ts < 120_000 ? f : null;
}

export async function ingest(raw: LocationObject[]) {
  const active = await db.query.trips.findFirst({ where: (t, { isNull }) => isNull(t.endedAt) });
  if (!active) return;
  const cfg = await getSettings();
  let prev = await loadLast();
  let add = 0, vmax = active.maxSpeedKmh;

  for (const l of raw) {
    const cur: Fix = { ts: l.timestamp, lat: l.coords.latitude, lon: l.coords.longitude,
      acc: l.coords.accuracy, speed: l.coords.speed };
    add += segmentKm(prev, cur);
    prev = cur;
    if (cur.speed != null && cur.speed >= 0) vmax = Math.max(vmax, cur.speed * 3.6);
  }
  last = prev;
  if (prev) await saveSetting('lastFix', prev);
  if (add <= 0) return;

  const charge = await db.query.charges.findFirst({ where: eq(charges.id, active.chargeId) });
  if (!charge) return;
  const newKm = charge.kmTotal + add;

  await db.update(trips).set({ distanceKm: active.distanceKm + add, maxSpeedKmh: vmax }).where(eq(trips.id, active.id));
  await db.update(charges).set({ kmTotal: newKm }).where(eq(charges.id, charge.id));

  const usable = usableRange(cfg.rangeKm, cfg.reserve);
  const fired: number[] = JSON.parse(charge.firedThresholds);
  const newly = crossed(charge.kmTotal, newKm, usable, cfg.thresholds).filter(t => !fired.includes(t));
  for (const t of newly) await notifyThreshold(t, remainingKm(cfg.rangeKm, cfg.reserve, newKm));
  if (newly.length)
    await db.update(charges).set({ firedThresholds: JSON.stringify([...fired, ...newly]) }).where(eq(charges.id, charge.id));
}

export async function resetLast() {
  last = null;
  await db.delete(settings).where(eq(settings.key, 'lastFix'));
}
