import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// CORRECCION: handler con las opciones actuales de expo-notifications.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupChannel() {
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync("range", {
      name: "Autonomía",
      // Falso positivo de eslint-plugin-import: expo-notifications reexporta
      // AndroidImportance vía `export *` (index.js y index.d.ts), pero el
      // resolvedor del plugin no sigue la cadena. TS y el runtime sí lo resuelven.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
    });
}

export async function notifyThreshold(t: number, left: number) {
  const pct = Math.round(t * 100);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: pct >= 95 ? "Busca dónde cargar" : "Autonomía al " + pct + " %",
      body: "Quedan aprox. " + left.toFixed(1) + " km (estimación).",
    },
    trigger: null,
  });
}

/** Aviso de movimiento detectado: no arranca el viaje, solo invita a iniciarlo. */
export async function notifyMotion() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "¿Inicias un viaje?",
      body: "EvoRange detectó movimiento. Abre la app y pulsa «Iniciar viaje».",
    },
    trigger: null,
  });
}

const IDLE_ID = "evorange-idle";
/** Recordatorio si la bicimoto no se usa en N días (cuidado de la batería en almacenamiento). */
export async function scheduleIdleReminder(days: number) {
  await Notifications.cancelScheduledNotificationAsync(IDLE_ID).catch(() => {});
  if (days <= 0) return;
  await Notifications.scheduleNotificationAsync({
    identifier: IDLE_ID,
    content: {
      title: "Revisa la batería",
      body:
        "Llevas " +
        days +
        " días sin usar la bicimoto. Revisa su carga siguiendo las indicaciones de la etiqueta.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: days * 86400,
    },
  });
}
