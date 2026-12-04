import { desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/data/db/client';
import { charges, trips } from '@/data/db/schema';

export const getOpenCharge = () =>
  db.query.charges.findFirst({ where: isNull(charges.closedAt), orderBy: desc(charges.startedAt) });
export const listCharges = () => db.select().from(charges).orderBy(desc(charges.startedAt));

export async function markFullCharge(bars?: number) {
  const now = Date.now();
  await db.update(charges).set({ closedAt: now }).where(isNull(charges.closedAt));
  await db.insert(charges).values({ startedAt: now, levelStartBars: bars ?? null });
}

// CORRECCION: antes actualizaba todas las cargas abiertas y tenía una línea sobrante.
export async function setLevelEnd(chargeId: number, barsLeft: number) {
  await db.update(charges).set({ levelEndBars: barsLeft }).where(eq(charges.id, chargeId));
}

export const getActiveTrip = () => db.query.trips.findFirst({ where: isNull(trips.endedAt) });
export const listTrips = () => db.select().from(trips).orderBy(desc(trips.startedAt));
export const getTrip = (id: number) => db.query.trips.findFirst({ where: eq(trips.id, id) });

export async function startTrip() {
  let c = await getOpenCharge();
  if (!c) { await markFullCharge(); c = await getOpenCharge(); }
  await db.insert(trips).values({ chargeId: c!.id, startedAt: Date.now() });
}
export async function endTrip() {
  await db.update(trips).set({ endedAt: Date.now() }).where(isNull(trips.endedAt));
}

/** Corrige la distancia de un viaje y ajusta el total de su carga. */
export async function editTripDistance(id: number, newKm: number) {
  const t = await getTrip(id);
  if (!t || newKm < 0) return;
  const delta = newKm - t.distanceKm;
  const c = await db.query.charges.findFirst({ where: eq(charges.id, t.chargeId) });
  if (!c) return;
  await db.update(trips).set({ distanceKm: newKm, edited: true }).where(eq(trips.id, id));
  await db.update(charges).set({ kmTotal: Math.max(0, c.kmTotal + delta) }).where(eq(charges.id, c.id));
}

export async function deleteTrip(id: number) {
  const t = await getTrip(id);
  if (!t) return;
  const c = await db.query.charges.findFirst({ where: eq(charges.id, t.chargeId) });
  if (c) await db.update(charges).set({ kmTotal: Math.max(0, c.kmTotal - t.distanceKm) }).where(eq(charges.id, c.id));
  await db.delete(trips).where(eq(trips.id, id));
}
