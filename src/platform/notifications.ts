import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "evorange_range";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupChannel() {
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: "Autonomía",
        importance: 4,
        showBadge: true,
      });
    } catch (e) {
      console.error("Error al configurar canal de notificaciones:", e);
    }
  }
}

export async function notifyThreshold(t: number, left: number) {
  const pct = Math.round(t * 100);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: pct >= 95 ? "Busca dónde cargar" : "Autonomía al " + pct + " %",
      body: "Quedan aprox. " + left.toFixed(1) + " km (estimación).",
      sound: true,
    },
    trigger: {
      channelId: CHANNEL_ID,
    },
  });
}

/** Aviso de movimiento detectado: no arranca el viaje, solo invita a iniciarlo. */
export async function notifyMotion() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "¿Inicias un viaje?",
      body: "EvoRange detectó movimiento. Abre la app y pulsa «Iniciar viaje».",
      sound: true,
    },
    trigger: {
      channelId: CHANNEL_ID,
    },
  });
}

const IDLE_ID = "evorange-idle";

/** Recordatorio si la bicimoto no se usa en N días. */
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
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: days * 86400,
      channelId: CHANNEL_ID,
    },
  });
}
