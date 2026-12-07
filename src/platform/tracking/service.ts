import * as Location from "expo-location";
import { LOCATION_TASK } from "./task";
import { resetLast } from "./engine";
import { getActiveTrip } from "@/data/repositories/chargeRepo";
import { getSettings } from "@/data/repositories/settingsRepo";

// Perfil de viaje: máxima fidelidad para medir km con precisión.
const TRIP_OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.BestForNavigation,
  distanceInterval: 10,
  timeInterval: 5000,
  foregroundService: {
    notificationTitle: "EvoRange",
    notificationBody: "Registrando tu viaje",
  },
};

// Perfil de vigilancia: menos consumo mientras se espera el inicio de un viaje.
const WATCH_OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.High,
  distanceInterval: 25,
  timeInterval: 10000,
  foregroundService: {
    notificationTitle: "EvoRange",
    notificationBody: "Detección automática de viaje",
  },
};

const isRunning = () => Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);

async function begin(options: Location.LocationTaskOptions) {
  if (await isRunning()) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  await Location.startLocationUpdatesAsync(LOCATION_TASK, options);
}

async function requestPermissions() {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== "granted") throw new Error("PERMISO_UBICACION");
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== "granted") throw new Error("PERMISO_SEGUNDO_PLANO");
}

async function hasPermissions() {
  const fg = await Location.getForegroundPermissionsAsync();
  const bg = await Location.getBackgroundPermissionsAsync();
  return fg.status === "granted" && bg.status === "granted";
}

/** Arranque manual de un viaje: pide permisos y usa el perfil de máxima precisión. */
export async function startTracking() {
  // Modo manual: la distancia la escribe la persona al cerrar el viaje, así que
  // no se arranca el GPS ni se piden permisos de ubicación.
  if ((await getSettings()).measureMode === "manual") {
    await resetLast();
    return;
  }
  await requestPermissions();
  await resetLast();
  await begin(TRIP_OPTIONS);
}

/**
 * Vigilancia pasiva (sin pedir permisos): activa el seguimiento para que el motor
 * detecte el inicio de un viaje solo. No hace nada si faltan permisos o ya está activo.
 */
export async function startWatch(): Promise<boolean> {
  if (!(await hasPermissions())) return false;
  if (await isRunning()) return true;
  await begin(WATCH_OPTIONS);
  return true;
}

/** Activa la vigilancia desde los ajustes: pide permisos y lanza el error si faltan. */
export async function enableWatch(): Promise<boolean> {
  await requestPermissions();
  if (await isRunning()) return true;
  await begin(WATCH_OPTIONS);
  return true;
}

/** Apaga la vigilancia solo si no hay un viaje en curso (en ese caso se sigue registrando). */
export async function stopWatch() {
  if (!(await getActiveTrip())) await stopTracking();
}

/**
 * Reanuda el seguimiento al abrir la app: si había un viaje en curso usa el perfil de
 * viaje; si no, activa la vigilancia cuando el auto-viaje está habilitado. Sin prompts.
 */
export async function resumeIfNeeded(): Promise<boolean> {
  if (await isRunning()) return true;
  if (!(await hasPermissions())) return false;
  if (await getActiveTrip()) {
    await begin(TRIP_OPTIONS);
    return true;
  }
  if ((await getSettings()).autoTrip) {
    await begin(WATCH_OPTIONS);
    return true;
  }
  return false;
}

export async function stopTracking() {
  if (await isRunning()) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
}
