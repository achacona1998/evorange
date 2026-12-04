# Lo que NO esta resuelto

- Web: no soportado (a proposito). `expo-sqlite` en web exige worker asincrono + binario WASM que Metro no resuelve por defecto, y `openDatabaseSync` en ambito global lanza hasta que el worker carga. Ademas `expo-task-manager`, ubicacion en segundo plano y notificaciones no operan en web. Ejecutar solo Android/iOS.
- Deteccion automatica de viaje: NO implementada. Exige ubicacion en segundo plano siempre activa (gasto de bateria y privacidad). Se deja el inicio manual.
- Validar en campo que la tarea escribe en SQLite con la app cerrada (usa /debug).
- Afinar maxAccM, minSpeedKmh, distanceInterval y alpha con un trayecto de 10 km y un odometro de referencia.
- Probar en 3 marcas de Android con ahorro de energia agresivo.
- Verificar la API de expo-file-system, expo-notifications y expo-document-picker en tu SDK.
- Iconos, splash, firma y build de produccion (eas.json incluido como base).
- iOS: no probado.
- Legal: haz revisar PRIVACIDAD.md, TERMINOS-Y-CONDICIONES.md y AVISO-DE-COPYRIGHT.md por un profesional antes de publicar (correo de contacto y jurisdiccion ya definidos).
- Si tienes un indicador de bateria real (BMS por Bluetooth o medidor con shunt), la app no lo usa todavia.
