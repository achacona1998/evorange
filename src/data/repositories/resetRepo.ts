import { db } from "@/data/db/client";
import {
  calibrations,
  charges,
  maintenance,
  settings,
  trips,
} from "@/data/db/schema";
import { stopTracking } from "@/platform/tracking/service";
import { scheduleIdleReminder } from "@/platform/notifications";

/**
 * Borra TODA la información de la app y la deja como recién instalada.
 * Detiene los servicios de ubicación y el recordatorio de inactividad antes de
 * vaciar las tablas, para no dejar tareas en segundo plano huérfanas.
 * Al vaciar `settings` también se reinician `onboarded`, `lastFix`, `stillSince`,
 * `motionStreak` y `motionMutedUntil`.
 */
export async function resetAll(): Promise<void> {
  await stopTracking();
  await scheduleIdleReminder(0);
  await db.transaction(async (tx) => {
    await tx.delete(trips);
    await tx.delete(charges);
    await tx.delete(calibrations);
    await tx.delete(maintenance);
    await tx.delete(settings);
  });
}
