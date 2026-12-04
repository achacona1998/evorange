# Correcciones por archivo
Cada archivo corregido lleva un comentario `// CORRECCION:` en el sitio del cambio.

| Archivo | Correccion |
|---|---|
| src/data/repositories/chargeRepo.ts | Se elimino la linea sobrante en closeChargeWithBars. Ahora `setLevelEnd(chargeId, bars)` actualiza solo la carga indicada, no todas las abiertas. |
| src/app/calibrate.tsx | Ya no cierra la carga al calibrar (antes el contador volvia a 0 sin marcar carga). Solo guarda el nivel final y ajusta la autonomia. Evita calibrar dos veces la misma carga sin confirmar. |
| src/domain/distance.ts | Se descartan huecos de mas de 10 min entre puntos (evita sumar saltos tras perder senal). |
| src/platform/tracking/engine.ts | El ultimo punto se persiste y se recupera si el proceso se reinicia (antes se perdia). Se ignora si tiene mas de 2 min. |
| src/platform/notifications.ts | Handler con las opciones actuales (shouldShowBanner/List), canal Android y recordatorio de inactividad. |
| src/app/_layout.tsx | Llama a setupChannel() al arrancar y registra las pantallas nuevas. |
| src/app/(tabs)/settings.tsx | Acceso a Diagnostico, respaldo/importacion y dias de inactividad. Exportacion CSV con la API nueva de expo-file-system. |
| src/app/(tabs)/history.tsx | Cada viaje abre la pantalla de edicion. |
| src/platform/tracking/task.ts | Latido de diagnostico y captura de errores. |
| Todos los textos | Tildes y signos de apertura corregidos. |
| package.json | No se incluye: genera las versiones con `npx expo install`. |
