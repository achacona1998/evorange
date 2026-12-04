import * as Location from 'expo-location';
import { LOCATION_TASK } from './task';
import { resetLast } from './engine';

export async function startTracking() {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') throw new Error('PERMISO_UBICACION');
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') throw new Error('PERMISO_SEGUNDO_PLANO');
  await resetLast();
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: 10,
    timeInterval: 5000,
    foregroundService: { notificationTitle: 'EvoRange', notificationBody: 'Registrando tu viaje' },
  });
}

export async function stopTracking() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
}
