# Lo que NO esta resuelto

- Web: no soportado (a proposito). `expo-sqlite` en web exige worker asincrono + binario WASM que Metro no resuelve por defecto, y `openDatabaseSync` en ambito global lanza hasta que el worker carga. Ademas `expo-task-manager`, ubicacion en segundo plano y notificaciones no operan en web. Ejecutar solo Android/iOS.
- Deteccion automatica de viaje: implementada como vigilancia pasiva (maquina de estados en engine.ts, activada desde ajustes o al abrir la app si ya hay permisos). Mantiene una notificacion de servicio y exige ubicacion "todo el tiempo". Falta validar el consumo real de bateria en campo; el perfil de vigilancia (accuracy, distanceInterval, timeInterval) se puede afinar en src/platform/tracking/service.ts.
- Validar en campo que la tarea escribe en SQLite con la app cerrada (usa /debug).
- Afinar maxAccM, minSpeedKmh, distanceInterval y alpha con un trayecto de 10 km y un odometro de referencia.
- Probar en 3 marcas de Android con ahorro de energia agresivo.
- Verificar la API de expo-file-system, expo-notifications y expo-document-picker en tu SDK.
- Iconos, splash, firma y build de produccion (eas.json incluido como base).
- iOS: no probado.
- Legal: haz revisar PRIVACIDAD.md, TERMINOS-Y-CONDICIONES.md y AVISO-DE-COPYRIGHT.md por un profesional antes de publicar (correo de contacto y jurisdiccion ya definidos).
- BMS Bluetooth (JBD / Xiaoxiang): integrado (lectura de SOC, voltaje y temperatura; calibracion por SOC real y alertas de 70/85/95% con fallback a km). Falta validar con la bateria real: confirmar el modelo, que no pida contrasena y afinar el parser ante variantes de firmware (cola /10). iOS sin probar.
- La vinculacion y la lectura del BMS son manuales (con la app abierta); no hay lectura continua en segundo plano.
