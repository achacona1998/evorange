import { eq, gte, sql } from "drizzle-orm";
import { db } from "@/data/db/client";
import { maintenance, charges, trips } from "@/data/db/schema";

export type MaintenanceRow = typeof maintenance.$inferSelect;
export type MaintenanceInput = {
  name: string;
  intervalKm: number;
  intervalDays: number | null;
};

export const totalKm = async () => {
  const r = await db
    .select({ s: sql<number>`coalesce(sum(${charges.kmTotal}),0)` })
    .from(charges);
  return r[0]?.s ?? 0;
};

/**
 * Media de km recorridos por día en la ventana indicada. Se usa para estimar la
 * fecha en la que una tarea llegará a su límite por kilometraje.
 */
export async function kmPerDay(windowDays = 30) {
  const since = Date.now() - windowDays * 86_400_000;
  const r = await db
    .select({ s: sql<number>`coalesce(sum(${trips.distanceKm}),0)` })
    .from(trips)
    .where(gte(trips.startedAt, since));
  const km = r[0]?.s ?? 0;
  return km / windowDays;
}

export const listMaintenance = () => db.select().from(maintenance);

export const addMaintenance = (input: MaintenanceInput) =>
  db.insert(maintenance).values({
    name: input.name,
    intervalKm: input.intervalKm,
    intervalDays: input.intervalDays,
  });

export const updateMaintenance = (id: number, input: MaintenanceInput) =>
  db
    .update(maintenance)
    .set({
      name: input.name,
      intervalKm: input.intervalKm,
      intervalDays: input.intervalDays,
    })
    .where(eq(maintenance.id, id));

export const deleteMaintenance = (id: number) =>
  db.delete(maintenance).where(eq(maintenance.id, id));

/** Reinserta una tarea borrada (para el "Deshacer" del Snackbar). */
export const restoreMaintenance = (row: MaintenanceRow) =>
  db.insert(maintenance).values(row);

export async function markDone(id: number) {
  await db
    .update(maintenance)
    .set({ lastDoneKm: await totalKm(), lastDoneAt: Date.now() })
    .where(eq(maintenance.id, id));
}
