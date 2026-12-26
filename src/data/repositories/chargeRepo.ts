import { desc, eq, isNull } from "drizzle-orm";
import { db } from "@/data/db/client";
import { calibrations, charges, trips } from "@/data/db/schema";

export const getOpenCharge = () =>
  db.query.charges
    .findFirst({
      where: isNull(charges.closedAt),
      orderBy: desc(charges.startedAt),
    })
    .then((r) => r ?? null);
export const getChargeById = (id: number) =>
  db.query.charges.findFirst({ where: eq(charges.id, id) }).then((r) => r ?? null);
export const listCharges = () =>
  db.select().from(charges).orderBy(desc(charges.startedAt));

export async function markFullCharge(bars?: number) {
  const now = Date.now();
  await db
    .update(charges)
    .set({ closedAt: now })
    .where(isNull(charges.closedAt));
  await db
    .insert(charges)
    .values({ startedAt: now, levelStartBars: bars ?? null });
}

// CORRECCION: antes actualizaba todas las cargas abiertas y tenía una línea sobrante.
export async function setLevelEnd(chargeId: number, barsLeft: number) {
  await db
    .update(charges)
    .set({ levelEndBars: barsLeft })
    .where(eq(charges.id, chargeId));
}

export const getActiveTrip = () =>
  db.query.trips.findFirst({ where: isNull(trips.endedAt) }).then((r) => r ?? null);
export const listTrips = () =>
  db.select().from(trips).orderBy(desc(trips.startedAt));
export const getTrip = (id: number) =>
  db.query.trips.findFirst({ where: eq(trips.id, id) }).then((r) => r ?? null);

export async function startTrip() {
  // Evita duplicar un viaje si ya hay uno abierto (p. ej. reapertura de la app).
  if (await getActiveTrip()) return;
  let c = await getOpenCharge();
  if (!c) {
    await markFullCharge();
    c = await getOpenCharge();
  }
  await db.insert(trips).values({ chargeId: c!.id, startedAt: Date.now() });
}
/**
 * Registra un viaje en modo manual: se inserta ya cerrado (misma marca de inicio
 * y fin) y suma sus km a la carga abierta. Evita el "viaje en curso" pegado.
 */
export async function logManualTrip(input: {
  km: number;
  weightKg: number | null;
  gear: string | null;
}) {
  const now = Date.now();
  let c = await getOpenCharge();
  if (!c) {
    await markFullCharge();
    c = await getOpenCharge();
  }
  if (!c) return;
  await db.insert(trips).values({
    chargeId: c.id,
    startedAt: now,
    endedAt: now,
    distanceKm: input.km,
    weightKg: input.weightKg,
    gear: input.gear,
  });
  await db
    .update(charges)
    .set({ kmTotal: c.kmTotal + input.km })
    .where(eq(charges.id, c.id));
}

/** Cierra el viaje activo, guardando opcionalmente sus condiciones. */
export async function endTrip(
  patch?: Partial<{
    weightKg: number | null;
    gear: string | null;
    speedBands: string | null;
  }>,
) {
  await db
    .update(trips)
    .set({ endedAt: Date.now(), ...patch })
    .where(isNull(trips.endedAt));
}

/** Corrige la distancia de un viaje y ajusta el total de su carga. */
export async function editTripDistance(id: number, newKm: number) {
  const t = await getTrip(id);
  if (!t || newKm < 0) return;
  const delta = newKm - t.distanceKm;
  const c = await db.query.charges.findFirst({
    where: eq(charges.id, t.chargeId),
  });
  if (!c) return;
  await db
    .update(trips)
    .set({ distanceKm: newKm, edited: true })
    .where(eq(trips.id, id));
  await db
    .update(charges)
    .set({ kmTotal: Math.max(0, c.kmTotal + delta) })
    .where(eq(charges.id, c.id));
}

/** Corrige el peso y la marcha de un viaje ya cerrado. */
export async function setTripConditions(
  id: number,
  patch: { weightKg: number | null; gear: string | null },
) {
  await db.update(trips).set(patch).where(eq(trips.id, id));
}

export async function deleteTrip(id: number) {
  const t = await getTrip(id);
  if (!t) return;
  const c = await db.query.charges.findFirst({
    where: eq(charges.id, t.chargeId),
  });
  if (c)
    await db
      .update(charges)
      .set({ kmTotal: Math.max(0, c.kmTotal - t.distanceKm) })
      .where(eq(charges.id, c.id));
  await db.delete(trips).where(eq(trips.id, id));
}

/** Borra una carga con sus viajes, de forma atómica. */
export async function deleteCharge(id: number) {
  await db.transaction(async (tx) => {
    await tx.delete(trips).where(eq(trips.chargeId, id));
    await tx.delete(charges).where(eq(charges.id, id));
  });
}

export async function updateCharge(
  id: number,
  patch: { levelStartBars?: number | null; levelEndBars?: number | null },
) {
  await db.update(charges).set(patch).where(eq(charges.id, id));
}

export const listCalibrations = () =>
  db.select().from(calibrations).orderBy(desc(calibrations.at));

export async function logCalibration(row: {
  at: number;
  chargeId: number | null;
  kmCycle: number;
  fractionUsed: number;
  rangeResult: number;
  weightKg?: number | null;
  gear?: string | null;
}) {
  await db.insert(calibrations).values(row);
}

/** Reinserta un viaje borrado y devuelve el total de km de su carga al valor previo. */
export async function restoreTrip(
  trip: typeof trips.$inferInsert,
  prevChargeKm: number,
) {
  await db.insert(trips).values(trip);
  await db
    .update(charges)
    .set({ kmTotal: prevChargeKm })
    .where(eq(charges.id, trip.chargeId));
}

/** Reinserta una carga borrada junto con sus viajes. */
export async function restoreCharge(
  charge: typeof charges.$inferInsert,
  chargeTrips: (typeof trips.$inferInsert)[],
) {
  await db.transaction(async (tx) => {
    await tx.insert(charges).values(charge);
    if (chargeTrips.length) await tx.insert(trips).values(chargeTrips);
  });
}
