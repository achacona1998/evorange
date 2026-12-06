import { eq, sql } from "drizzle-orm";
import { db } from "@/data/db/client";
import { maintenance, charges } from "@/data/db/schema";

export const totalKm = async () => {
  const r = await db
    .select({ s: sql<number>`coalesce(sum(${charges.kmTotal}),0)` })
    .from(charges);
  return r[0]?.s ?? 0;
};
export const listMaintenance = () => db.select().from(maintenance);
export const addMaintenance = (name: string, intervalKm: number) =>
  db.insert(maintenance).values({ name, intervalKm });
export const deleteMaintenance = (id: number) =>
  db.delete(maintenance).where(eq(maintenance.id, id));
/** Reinserta una tarea borrada (para el "Deshacer" del Snackbar). */
export const restoreMaintenance = (row: {
  id: number;
  name: string;
  intervalKm: number;
  lastDoneKm: number;
}) => db.insert(maintenance).values(row);
export async function markDone(id: number) {
  await db
    .update(maintenance)
    .set({ lastDoneKm: await totalKm() })
    .where(eq(maintenance.id, id));
}
