import * as TaskManager from "expo-task-manager";
import { db } from "@/data/db/client";
import { settings } from "@/data/db/schema";
import { ingest } from "./engine";

export const LOCATION_TASK = "evorange-location";

// Latido de diagnóstico: demuestra que la tarea escribe en SQLite en segundo plano.
async function heartbeat(n: number) {
  const v = JSON.stringify({ at: Date.now(), points: n });
  await db
    .insert(settings)
    .values({ key: "debugHeartbeat", value: v })
    .onConflictDoUpdate({ target: settings.key, set: { value: v } });
}

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }: any) => {
  if (error || !data) return;
  const locations = data.locations ?? [];
  try {
    await heartbeat(locations.length);
    await ingest(locations);
  } catch (e) {
    console.warn("EvoRange task error", e);
  }
});
