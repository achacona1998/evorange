# EvoRange — Diseño: mejoras funcionales + glassmorphism

- **Fecha:** 4 de diciembre de 2026
- **Estado:** Diseño aprobado, pendiente de plan de implementación
- **Basado en:** Spec_EvoRange_App.pdf v1.0 y EvoRange_Arquitectura_ReactNative_Expo.pdf
- **Plataforma:** React Native + Expo (SDK 58), TypeScript, Android primero

---

## 1. Objetivos de esta iteración

1. Dejar el proyecto **ejecutable y robusto** (hoy no arranca por dependencias, entry y migraciones pendientes).
2. Añadir **detección automática de viaje** (spec v1.1).
3. Completar la **gestión de datos** (editar/borrar cargas, respaldo validado, CSV ampliado, deshacer).
4. Ampliar las **estadísticas** (tendencia de autonomía, velocidad media, resúmenes).
5. Rediseñar la **UI con glassmorphism** en todos los componentes, fondo con **gradiente sutil** y **área segura** (paddings superior e inferior).

## 2. Alcance

**Dentro:** los cinco bloques anteriores.
**Fuera:** lectura del BMS/controlador, telemetría en la nube, cuentas de usuario, iOS como objetivo primario.

---

## 3. Base ejecutable y robusta

### 3.1 Correcciones de configuración
- `package.json`:
  - `"main": "index.ts"` (hoy apunta a `expo-router/entry`, por lo que [index.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/index.ts) no se ejecuta y la tarea GPS no se registra al arrancar).
  - Añadir dependencias de runtime: `expo-sqlite`, `expo-location`, `expo-task-manager`, `expo-notifications`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-linear-gradient`, `expo-blur`, `drizzle-orm`, `@tanstack/react-query`.
  - Añadir devDependencies: `drizzle-kit`, `jest`, `jest-expo`, `@types/jest`.
  - Scripts: `typecheck` (`tsc --noEmit`), `test` (`jest`).
  - Versiones fijadas con `npx expo install` según el SDK instalado.
- Generar la carpeta `drizzle/` (migraciones) con `npx drizzle-kit generate`. Requerida por el import en [_layout.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/_layout.tsx#L7).

### 3.2 Limpieza de residuos de la plantilla Expo
Eliminar archivos sin uso por EvoRange: `src/components/*`, `src/hooks/*`, `src/constants/theme.ts`, `src/global.css`, assets `react-logo*` y `scripts/reset-project.js`. Verificar que ninguna pantalla los importe antes de borrar.

---

## 4. Detección automática de viaje (spec v1.1)

### 4.1 Enfoque
Un **único** task de ubicación (`evorange-location`) que ramifica según el estado:
- Si hay viaje activo → ingesta normal (igual que hoy).
- Si no hay viaje y el modo automático está activo → modo vigilancia de bajo consumo; al superar el umbral de movimiento, arranca el viaje (y sube la precisión).
- Auto-parada: si permanece sin movimiento durante N minutos, cierra el viaje.

### 4.2 Componentes
- `src/domain/motion.ts` — máquina de estados pura y testeable: `idle | watching | moving | stopped`, con funciones puras que reciben puntos y configuración y devuelven la transición. Sin imports de React/Expo.
- `src/domain/__tests__/motion.test.ts` — casos: no arranca con deriva en reposo; arranca tras movimiento sostenido; requiere parada sostenida para cerrar; no arranca si ya hay viaje.

### 4.3 Ajustes nuevos (persistidos en `settings`)
- `autoTrip` (booleano, por defecto `false`).
- `autoStartMinSpeedKmh` y `autoStartDistanceM` (sensibilidad de arranque).
- `autoStopMinutes` (minutos en reposo para cerrar, por defecto 5).

### 4.4 Consideraciones
- La ubicación siempre activa consume batería: se muestreará de forma adaptativa y se avisará en la guía de ahorro.

---

## 5. Gestión completa de datos

- **Cargas:** editar (nivel de barras inicial/final, notas) y borrar. Borrar una carga elimina sus viajes y recalcula totales de forma consistente (dentro de una transacción).
- **Respaldo JSON:** validación de integridad antes de importar (versión del formato, tipos de cada campo y que cada `trip.chargeId` apunte a una carga existente). Importación transaccional: si la validación falla, no se toca la base.
- **CSV ampliado:** exportar cargas y viajes (además del CSV de viajes actual).
- **Deshacer:** confirmación + Snackbar con acción "Deshacer" para borrados (restaurando desde una instantánea en memoria).

---

## 6. Estadísticas ampliadas

- Nueva tabla `calibrations` (fecha, kmCiclo, fraccionUsada, autonomiaResultante) para trazar la **evolución de la autonomía** en el tiempo. Requiere nueva migración.
- Métricas: velocidad media por viaje, número de cargas, km por carga y resúmenes por periodo (semana/mes).
- Gráficos con `View`s (barras y una mini-línea de tendencia) para no añadir librerías de charts.

---

## 7. UI: glassmorphism + gradiente + área segura

### 7.1 Fondo
- `LinearGradient` (expo-linear-gradient) a pantalla completa con degradado sutil azul-grafito, en el layout raíz, posicionado absoluto (ignora insets, sin bordes visibles).

### 7.2 Tokens de tema (`src/ui/theme.ts`)
- Colores de vidrio: fondo `rgba` semitransparente, borde luminoso `rgba(255,255,255,~0.14)`, brillo interno superior.
- Acentos: azul eléctrico (principal), verde neón (ok/éxito), ámbar (alerta), rojo (crítico).
- Radios, espaciados, elevación/sombras y niveles de blur.

### 7.3 Componentes
- Nuevos: `GradientBackground`, `GlassSurface` (tarjeta con vidrio; `expo-blur` real sólo en superficies clave, con degradado de respaldo), `StatTile`, `Chip`, `EmptyState`, `Skeleton` (shimmer con reanimated), `Snackbar` (+ proveedor).
- Existentes en [components.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/ui/components.tsx) reescritos sobre el sistema de vidrio (`Card`, `Btn`, `Bar`, `Muted`).
- Skeleton/shimmers al cargar en Historial y Estadísticas.

### 7.4 Aplicación
Todas las pantallas migran al nuevo sistema: pestañas, viaje, edición de viaje, calibración, mantenimiento, permisos, guía de batería y diagnóstico.

### 7.5 Área segura (paddings superior e inferior)
- Envolver la app en `SafeAreaProvider` (react-native-safe-area-context ya está en dependencias).
- Layout raíz y pantallas usan `useSafeAreaInsets`:
  - **Padding superior**: evita solapar la barra de estado / notch.
  - **Padding inferior**: evita solapar los botones de navegación o la barra por gestos.
- Reglas:
  - `SafeAreaView` con `edges` adecuados en contenedores principales.
  - `ScrollView`/`FlatList` suman el inset inferior al `contentContainerStyle` (`paddingBottom`) para no ocultar el último elemento.
  - **Modales y hojas:** contenido y botones con margen respecto a los insets; botones de cierre en las esquinas.
  - El gradiente de fondo sí ocupa toda la pantalla (fuera del área segura).

---

## 8. Arquitectura de archivos

**Nuevos**
- `src/domain/motion.ts`, `src/domain/__tests__/motion.test.ts`
- `src/ui/Background.tsx`, `src/ui/GlassSurface.tsx`, `src/ui/Skeleton.tsx`, `src/ui/Snackbar.tsx`
- `drizzle/` (migraciones generadas)

**Modificados**
- `package.json`, `app.json`, `tsconfig.json` (si aplica)
- `src/app/_layout.tsx` (SafeAreaProvider + gradiente + Snackbar)
- `src/app/(tabs)/*` y pantallas raíz (glass + safe area + nuevas funcionalidades)
- `src/ui/theme.ts`, `src/ui/components.tsx`
- `src/data/db/schema.ts` (tabla `calibrations`)
- `src/data/repositories/chargeRepo.ts` (editar/borrar cargas, calibraciones), `settingsRepo.ts` (nuevos ajustes)
- `src/data/export/backup.ts` (CSV ampliado, respaldo validado)
- `src/platform/tracking/engine.ts` y `task.ts` (modo vigilancia/auto-viaje)
- `src/state/queries.ts` (hooks para calibraciones y ajustes nuevos)

---

## 9. Validación

- Tests de dominio (motion, range, distance) en verde.
- `npm run typecheck` con 0 errores.
- Prueba manual del seguimiento en segundo plano y del auto-viaje mediante la pantalla Diagnóstico.
- Verificación visual del glassmorphism y del área segura en dispositivo/emulador con distintas barras del sistema.

---

## 10. Riesgos

- `expo-blur` en Android puede costar FPS → uso limitado a superficies puntuales con respaldo degradado.
- Auto-viaje exige ubicación siempre activa → muestreo adaptativo y avisos de consumo.
- La nueva migración no puede verificarse en dispositivo desde este entorno.
- Eliminar residuos de plantilla podría romper imports si alguno se usa: se comprobará antes de borrar.

---

## 11. Fuera de alcance (para futuras iteraciones)

- Lectura de voltaje/corriente por CAN/UART/BLE, medidor externo con shunt, módulo ESP32.
- Sincronización en la nube, cuenta de usuario, widget de inicio.
- i18n más allá del español (la spec lo deja "listo para otros idiomas"; no se implementa ahora).
