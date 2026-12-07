# Spec — Reset de app, onboarding inicial, aviso de movimiento y entrada manual de distancia

- **Fecha:** 2026-12-07
- **Proyecto:** EvoRange (React Native + Expo + TypeScript)
- **Estado:** Propuesto (pendiente de aprobación del usuario)

---

## 1. Objetivo

Cerrar cuatro necesidades detectadas en el uso real:

1. **Restablecer la app**: un botón en Ajustes que borre toda la información y
   deje la app como recién instalada.
2. **Onboarding**: configuración inicial guiada la primera vez que se abre la app.
3. **Aviso de movimiento**: la app avisa con demasiada frecuencia sin movimiento real.
4. **Distancia manual**: poder registrar la distancia recorrida sin GPS y contar
   con una sección de **comprobación** que explique y permita calcular la autonomía
   real del vehículo.

## 2. Decisiones confirmadas

| Tema                | Decisión                                                                       |
| ------------------- | ------------------------------------------------------------------------------ |
| Organización        | Un solo spec, implementación **por etapas** (commit + OK por etapa).           |
| Modo manual         | Selector **GPS / Manual** en Ajustes (ajuste global).                          |
| Comprobación        | Pantalla nueva **“Prueba de autonomía”**.                                      |
| Acceso a la prueba  | Desde la pantalla **Calibrar**.                                                |
| Aviso de movimiento | Detección **más estricta** (2 lotes consecutivos) **+** botón “Silenciar 8 h”. |
| Onboarding          | **Completo** (esencial + detección automática + inactividad + permisos).       |
| Reset               | **Borrado total + onboarding** (deja la app como recién instalada).            |

## 3. Estado actual relevante

- **Ajustes** ya son una tabla clave-valor (`settings`), por lo que añadir claves
  nuevas **no requiere migración** (`src/data/repositories/settingsRepo.ts`).
- **Motor de tracking** (`src/platform/tracking/engine.ts`): en modo vigilancia
  avisa con `hasStartedMotion(...)` y un cooldown de 10 min (`promptMotion`).
  La velocidad ya se filtra con `reliableSpeedKmh` (fix previo).
- **Dominio de movimiento** (`src/domain/motion.ts`): `defaultMotion`, `hasStartedMotion`.
- **Servicio** (`src/platform/tracking/service.ts`): `startTracking()` arranca GPS
  con `TRIP_OPTIONS`; `startWatch()`/`stopWatch()` para la vigilancia.
- **Inicio viaje** (`src/app/(tabs)/index.tsx`): `onStart` = `saveSetting("motionPromptAt", null)`
  → `startTrip()` → `startTracking()`.
- **Fin viaje** (`src/app/trip.tsx`): `doStop` = `endTrip()` → `stopTracking()` + resto.
- **Calibrar** (`src/app/calibrate.tsx`): usa `updateRange` + `logCalibration`.
- **Respaldo** (`src/data/export/backup.ts`): patrón de borrado por tablas en
  `importBackup`. Tablas: `charges`, `trips`, `settings`, `maintenance`, `calibrations`.

## 4. Ajustes nuevos (claves en `settings`)

| Clave              | Tipo                | Default | Uso                                                     |
| ------------------ | ------------------- | ------- | ------------------------------------------------------- |
| `onboarded`        | `boolean`           | `false` | Marca que el onboarding ya se completó.                 |
| `measureMode`      | `"gps" \| "manual"` | `"gps"` | Modo de medición de distancia.                          |
| `motionMutedUntil` | `number \| null`    | `null`  | Avisos de movimiento silenciados hasta ese instante.    |
| `motionStreak`     | `number`            | `0`     | Lotes consecutivos con movimiento real (para el aviso). |

Añadir estos campos a `AppSettings` y a `DEFAULTS` en `settingsRepo.ts`.

---

## 5. Diseño por etapas

### Etapa 1 — Restablecer app

**Datos.** Nuevo módulo `src/data/repositories/resetRepo.ts`:

```ts
export async function resetAll(): Promise<void>;
```

Borra en **una transacción** `trips`, `charges`, `calibrations`, `maintenance` y
`settings`. Como `settings` se vacía, también desaparecen `onboarded`, `lastFix`,
`stillSince`, `motionStreak` y `motionMutedUntil` → estado de fábrica.

**Servicios.** Antes de borrar: `stopTracking()` y `scheduleIdleReminder(0)`
(cancela el recordatorio; ya soporta `days <= 0`).

**UI.** En `src/app/(tabs)/settings.tsx`, al final, sección **“Zona peligrosa”**
con `Btn kind="danger" label="Restablecer app"`. Confirmación en dos pasos:

1. `Alert` destructivo: _“Se borrarán TODOS los datos: viajes, cargas,
   calibraciones, mantenimiento y ajustes. Esto no se puede deshacer.”_
2. Segundo `Alert` que exige pulsar **“Sí, borrar todo”**.

> Se usan dos `Alert` en cadena en lugar de pedir escribir “BORRAR” porque
> `Alert.prompt` (con campo de texto) no es portable a Android.

Al terminar: `refresh()` + Snackbar _“App restablecida”_. El gate de la Etapa 2
redirige al onboarding.

**Criterios de aceptación**

- Tras restablecer, Inicio muestra valores por defecto (autonomía 60 km, sin viajes).
- Se vuelve a mostrar el onboarding.

---

### Etapa 2 — Onboarding inicial

**Flag.** `onboarded: boolean` (default `false`).

**Pantalla.** `src/app/onboarding.tsx`, a pantalla completa (sin header). Wizard con
indicador de progreso, un paso por pantalla, botón **Omitir** (usa defaults) y
**Siguiente / Finalizar**:

1. **Bienvenida** — _“EvoRange estima la autonomía de tu bicimoto. Configura lo
   básico en un minuto.”_
2. **Autonomía inicial (km)**.
3. **Reserva de seguridad (%)**.
4. **Barras de la batería**.
5. **Detección automática de viaje** (switch) + velocidad y distancia de aviso.
6. **Aviso de inactividad (días)**.
7. **Permisos de ubicación** — botón que los solicita; sólo obligatorio si activa
   la detección automática (si no, permitir continuar).

Al finalizar: guarda los ajustes + `onboarded: true` y `router.replace("/(tabs)")`.

**Gate.** En `src/app/_layout.tsx`, tras `success` de las migraciones, si
`!onboarded` → `router.replace("/onboarding")`. Registrar la ruta en el `Stack`:

```tsx
<Stack.Screen name="onboarding" options={{ headerShown: false }} />
```

**Estética.** Glass + neumorfismo, un paso por pantalla, botón de cierre/omitir
en esquina, transiciones suaves (`cubic-bezier`), tokens de `src/ui/theme.ts`.

**Criterios de aceptación**

- En primer arranque (o tras reset) aparece el onboarding.
- Al terminar/omitir, no vuelve a aparecer.

---

### Etapa 3 — Aviso de movimiento

**Detección más estricta (dominio).** En `src/domain/motion.ts`:

- Añadir `promptStreak: 2` a `MotionCfg` / `defaultMotion`.
- `nextMotionStreak(streak, moving)` → `moving ? streak + 1 : 0`.
- `shouldPromptMotion(streak, cfg)` → `streak >= cfg.promptStreak`.

**Motor.** En `src/platform/tracking/engine.ts`, en modo vigilancia:

- Cargar y persistir `motionStreak` (`loadMotionStreak()` análogo a `loadStillSince`).
- `moving = cfg.autoTrip && hasStartedMotion(motionSpeedKmh, add, motionCfg)`.
- `streak = nextMotionStreak(streak, moving)`; guardar.
- Avisar sólo si `shouldPromptMotion(streak)` **y** no está silenciado **y** pasa el
  cooldown de 10 min. Tras avisar, reiniciar la racha a 0.

**Silencio.** En `promptMotion`:

```ts
if (mutedUntil && now < mutedUntil) return;
```

Leyendo `motionMutedUntil` de los ajustes.

**UI.** En settings.tsx, dentro de la tarjeta de detección automática:

- Botón **“Silenciar avisos 8 h”** → `saveSetting("motionMutedUntil", Date.now() + 8*3600_000)`.
- Si está silenciado, mostrar _“Avisos silenciados hasta HH:MM”_ + botón **“Reactivar”**.

**Limpieza.** `resetLast()` y `resetAll()` reinician `motionStreak`.

**Criterios de aceptación**

- En reposo (deriva) no se dispara el aviso.
- Un pico aislado no avisa; movimiento sostenido (≥ 2 lotes) sí.
- Con el silencio activo, no llega ninguna notificación de movimiento.

---

### Etapa 4 — Modo manual + Prueba de autonomía

**Ajuste.** `measureMode: "gps" | "manual"` (default `gps`), como selector de 2
chips en settings.tsx (sección nueva “Medición de distancia”).

**Servicio.** En `startTracking()`: si `measureMode === "manual"`, **no** arrancar
el GPS ni pedir permisos (sólo `resetLast()`). El viaje se crea igual (`startTrip`).

**Fin de viaje manual.** En `src/app/trip.tsx`: si `measureMode === "manual"`, el
botón “Terminar viaje” abre un modal con un `TextInput` numérico **“Km recorridos”**;
al confirmar: `editTripDistance(trip.id, km)` → `endTrip()` → resto del cierre.
En modo `gps` se mantiene el comportamiento actual. Además, en modo manual la
pantalla muestra una nota: _“Modo manual: al terminar escribe los km recorridos.”_

**Prueba de autonomía.** Pantalla nueva `src/app/range-test.tsx` (ruta registrada
en el `Stack`, título “Prueba de autonomía”), accesible desde `calibrate.tsx` con
un botón **“¿Cómo medir mi autonomía real?”**. Contenido:

1. **Explicación** — _“Esta sección sirve para que calcules la autonomía real de
   tu vehículo: cargar al 100 %, rodar hasta agotar la batería y registrar los km.”_
2. **Guía por pasos** con estado del ciclo actual (carga activa, km acumulados
   `c.kmTotal`).
3. **Cálculo** reutilizando `updateRange(rangeKm, kmCiclo, fracciónUsada)`;
   permite elegir el nivel final por barras (o SOC real si el BMS está activo),
   igual que Calibrar.
4. **Resultado** — muestra la autonomía estimada, la guarda con `logCalibration`
   y actualiza `rangeKm` (Snackbar de confirmación).

Funciona tanto en modo GPS como manual (no depende del GPS para el cálculo).

**Criterios de aceptación**

- Con `measureMode = "manual"`, “Iniciar viaje” no activa el GPS ni pide permisos.
- Al cerrar un viaje manual, los km escritos actualizan viaje + carga + autonomía.
- La Prueba de autonomía explica su propósito y guarda el resultado.

---

## 6. Orden de implementación y commits

1. **Etapa 1** — reset (`resetRepo.ts` + settings.tsx) → commit.
2. **Etapa 2** — onboarding (`onboarding.tsx` + gate en `_layout.tsx` + flag) → commit.
3. **Etapa 3** — aviso (dominio + engine + UI) → commit.
4. **Etapa 4** — modo manual + Prueba de autonomía (service, trip, calibrate,
   range-test) → commit.

Cada etapa: `npm run typecheck` + `npm run lint` + `npm test` en verde antes de
commitear, y **commit/push sólo con OK explícito** del usuario.

## 7. Pruebas automáticas

- `motion.test.ts`: `nextMotionStreak` (sube con movimiento, baja con reposo) y
  `shouldPromptMotion` (no avisa con racha < 2, sí con ≥ 2).
- Reutilizar tests de `distance.ts`/`reliableSpeedKmh` (ya existentes).
- Lógica nueva con dependencias de SQLite se valida manualmente en dispositivo.

## 8. Riesgos

- **Gate del onboarding** puede provocar un parpadeo al arrancar: manejar con
  estado de carga y `router.replace` una sola vez.
- **resetAll** debe detener servicios **antes** de borrar para no dejar tareas
  de ubicación huérfanas.
- **Modo manual** en `trip.tsx` cambia el flujo de cierre: cuidar que
  `editTripDistance` corre **antes** de `endTrip`.

## 9. No-objetivos (YAGNI)

- Acciones de silencio dentro de la propia notificación.
- Histórico dedicado de pruebas de autonomía (se reutiliza `calibrations`).
- Multi-vehículo o perfiles.
