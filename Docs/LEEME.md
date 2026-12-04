# EvoRange - proyecto completo (Expo + React Native + SQLite)
Contiene TODO lo anterior (spec, pantallas, base de datos) con las correcciones aplicadas y las funciones que faltaban.
NO ha sido ejecutado ni probado en un dispositivo. Revisa CORRECCIONES.md y PENDIENTES.md.

## Puesta en marcha
1. Crea el proyecto base: `npx create-expo-app@latest evorange --template blank-typescript`
2. Copia el contenido de este ZIP encima del proyecto (reemplaza app.json, babel.config.js, etc.).
3. Borra `App.tsx` y el `index.ts` generado si choca; usa el index.ts de este ZIP.
4. En package.json pon `"main": "index.ts"`.
5. `npx expo install expo-sqlite expo-location expo-task-manager expo-notifications expo-file-system expo-sharing expo-document-picker expo-router expo-linking expo-constants expo-status-bar react-native-safe-area-context react-native-screens`
6. `npm i drizzle-orm babel-plugin-inline-import zustand @tanstack/react-query date-fns`
7. `npm i -D drizzle-kit jest jest-expo @types/jest`
8. `npx drizzle-kit generate`  (crea la carpeta drizzle/ con migrations.js)
9. `npx expo run:android` (development build; no sirve Expo Go).
10. Prueba /debug (Ajustes > Diagnostico) antes de confiar en el conteo.

Las versiones las fija `npx expo install` segun tu SDK. Si alguna API cambio (sobre todo expo-file-system y expo-notifications), ajusta segun la documentacion de tu version.
