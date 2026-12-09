# Plan de mejoras UX y funcionalidad — EvoRange

**Fecha:** 2026-12-09
**Estado:** Propuesto (pendiente de aprobación)
**Origen:** Pruebas de la APK en dispositivos reales (paquete de 8 puntos).

---

## 1. Contexto

Tras probar la APK, el usuario reporta 8 puntos de UX/funcionalidad. El punto 2
(no poder iniciar viaje) es un **bug de flujo**, no de UI. Varios puntos comparten
infraestructura nueva (modales con estilo de la app, modelo de mantenimiento
ampliado, odómetro). Este plan organiza el trabajo en 6 frentes (WS) con detalle
de archivos y enfoque técnico.

### Diagnóstico del "viaje en curso" pegado (puntos 2 y 3)

- `startTrip()` ([chargeRepo.ts](src/data/repositories/chargeRepo.ts)) crea un viaje
  con `endedAt = null` y hace *early return* si ya existe uno abierto.
- En **modo manual** no hay GPS: `startTracking()` solo limpia el estado y vuelve.
  El auto-cierre del motor (`shouldAutoStop`) vive en `ingest()` y **solo corre en
  segundo plano con GPS**, así que en manual el viaje **nunca se cierra solo**.
- Resultado: Inicio muestra siempre "Ver viaje en curso" y cada distancia
  introducida llama a `editTripDistance()`, que **edita ese mismo viaje**
  (`delta = nueva − anterior`) borrando la anterior.
- Además, en la vista de viaje activo se muestran tarjetas en vivo
  (Distancia / Media / Tiempo) que no tienen sentido en modo manual.

**Decisión confirmada:** en modo manual **no habrá viaje en curso persistente**;
un botón "Registrar viaje" abre un modal y crea el viaje ya cerrado.

---

## 2. Frentes de trabajo

### WS1 — Modo manual: "Registrar viaje" (puntos 2 y 3)

**Objetivo:** En modo manual, registrar un viaje como un registro puntual
(km / peso / marcha), sin viaje abierto, sin métricas en vivo y sin que una
entrada sustituya a la anterior.

**Cambios:**
1. `chargeRepo.ts`: nueva función `logManualTrip({ km, weightKg, gear })`:
   - Reutiliza la carga abierta (o crea una implícita con el mismo criterio que
     `startTrip`) y suma `km` a `charges.kmTotal`.
   - Inserta un viaje con `startedAt = endedAt = now`, `distanceKm = km`,
     `weightKg`, `gear`, `edited = false`.
2. `src/ui/TripConditionsModal.tsx` (nuevo componente compartido):
   - Modal con estilo de la app: título, campo km (opcional), chips de peso
     (presets + input) y chips de marcha. Reutilizado por el cierre de viaje GPS
     (`trip.tsx`) y por el registro manual (`index.tsx`).
3. `(tabs)/index.tsx`:
   - Si `measureMode === "manual"` → botón **"Registrar viaje"** (abre el modal).
   - Si `measureMode === "gps"` → se mantiene "Iniciar viaje" / "Ver viaje en curso".
   - Prellenar peso/marcha con la selección actual de Inicio.
4. `trip.tsx`: la vista de viaje activo solo aplica a GPS. Si por datos heredados
   hubiera un viaje en modo manual, no mostrar métricas en vivo.

**Criterios de aceptación:**
- En manual, cada registro crea un viaje independiente y suma km; dos viajes
  seguidos (10 km y 20 km) dan **30 km** acumulados.
- Nunca aparece "Ver viaje en curso" en manual.
- Se ocultan Distancia/Media/Tiempo en manual.

**Tests:** unit para `logManualTrip` (suma acumulada, creación de carga implícita).

---

### WS2 — Calibración con cualquier tramo (punto 1)

**Objetivo:** No exigir un recorrido/descarga previa; calibrar con el tramo que
el usuario ya tenga, extrapolando a carga completa. Cuanto mayor el % usado,
más precisa la estimación (solo se avisa, no se bloquea).

**Cambios (`calibrate.tsx`):**
- Eliminar el bloqueo por falta de ciclo: si no hay carga abierta, crear una
  implícita al entrar (o al aplicar) para poder medir, sin obligar a pulsar
  "Carga completa" ni a agotar la batería.
- Permitir aplicar con **cualquier `fractionUsed`** (barras o SOC), incluido un
  tramo pequeño. Sustituir el mensaje de "menos del 20 %" por un aviso de
  precisión (informativo, no bloqueante).
- Recalibrar la misma carga: mantener el aviso pero permitirlo.
- Actualizar textos ("¿Para qué sirve?" / "Pasos") para reflejar que **cualquier
  tramo sirve** y que el resultado mejora con más tramo.

**Criterios de aceptación:**
- Se puede calibrar tras un tramo corto sin marcar "Carga completa".
- La autonomía resultante se actualiza y se refleja en Inicio.

---

### WS3 — Ajustes: espaciado (puntos 4 y 5)

**Cambios (`(tabs)/settings.tsx`):**
- Pie de guardado: `paddingTop` y `paddingBottom` **iguales** (`space.sm`). La
  safe-area inferior se gestiona con margen para no dejar el botón bajo la barra
  del sistema (no como padding, para que el espaciado visual sea simétrico).
- Contenido del `ScrollView`: aumentar `paddingBottom` para que **la última card**
  quede separada del contenedor del botón de guardar (hueco visible ≥ `space.md`).

**Criterios de aceptación:**
- El hueco por encima y por debajo del botón "Guardar" se ve igual.
- Hay separación clara entre la última card ("Zona peligrosa") y el pie.

---

### WS4 — Mantenimiento (punto 6)

**Objetivo:** Explicar para qué sirve y ampliarlo.

**Cambios de datos (`schema.ts` + migración):**
- `maintenance`: nuevas columnas
  - `intervalDays` (integer, nullable) — intervalo por tiempo.
  - `lastDoneAt` (integer, nullable) — marca de tiempo del último "hecho".
- Generar migración Drizzle compatible (no rompe datos previos).

**Cambios de repositorio (`maintenanceRepo.ts`):**
- `addMaintenance`, `updateMaintenance`, `markDone` (km + fecha), y cálculo de
  estado: km restantes, días restantes y **fecha estimada** de vencimiento según
  el ritmo de uso reciente (km/día).

**Cambios de UI (`maintenance.tsx`):**
- Card "¿Para qué sirve?".
- Por tarea: **barra de progreso** de km restantes, estado (al día / próximo /
  vencido) con color, días/fecha estimada, y acciones **Editar** (modal) y
  Eliminar (con Deshacer, ya existente).
- Alta rápida con **presets de mantenimiento de vehículo** (aceite, filtro de
  aire, frenos, cadena/correa, llantas, bujía, batería, kit de arrastre, etc.)
  como chips que precargan nombre + intervalos.

**Criterios de aceptación:**
- Se puede crear una tarea por km, por tiempo o ambos.
- Editar y eliminar funcionan; el progreso y la fecha estimada se muestran.

---

### WS5 — Modales con estilo de la app (punto 7)

**Objetivo:** Reemplazar **todos** los `Alert.alert` por diálogos nativos de la
app, con el diseño glass/neumorfismo actual.

**Cambios:**
1. `src/ui/Dialog.tsx` (nuevo): `DialogProvider` + hook `useDialog()` que expone:
   - `alert({ title, message })` — informativo.
   - `confirm({ title, message, confirmLabel, cancelLabel, destructive })` —
     devuelve `Promise<boolean>` (o callbacks) para confirmaciones.
   - Render con `Modal` + `Surface`/`GlassSurface` + `Btn` (reutiliza el sistema
     de botones actual). Cola de un diálogo a la vez.
2. `_layout.tsx`: montar `DialogProvider` (junto a `SnackbarProvider`).
3. Reemplazar los 26 usos de `Alert.alert` en:
   - `(tabs)/index.tsx` (carga completa, error al iniciar),
   - `trip.tsx` (km inválidos, error al terminar),
   - `calibrate.tsx` (sin ciclo, nivel final, recalibrar),
   - `maintenance.tsx` (eliminar tarea, nombre requerido),
   - `(tabs)/history.tsx` (borrar viaje/carga),
   - `onboarding.tsx`, `trip-edit.tsx`, `(tabs)/settings.tsx`
     (autonomía/reserva inválidas, importar, restablecer),
   - `bms.tsx` (vincular, desvincular).
   - Casos destacados por el usuario: **carga completa**, **eliminar**,
     **restablecer app**.

**Criterios de aceptación:**
- No queda ningún `Alert.alert` en el código.
- Los diálogos respetan el estilo (vidrio/neumorfismo, textos legibles).

---

### WS6 — Odómetro total de la moto (punto 8)

**Objetivo:** Permitir introducir los km totales reales del tablero de la moto y
contrastarlos con lo calculado por la app, como verificación.

**Cambios:**
- `settingsRepo.ts`: nuevos ajustes
  - `odometerKm: number` (0 = sin definir).
  - `odometerAt: number | null` (fecha de la última lectura).
- Ajustes: nueva card "Odómetro del vehículo" con input de km y guardado; muestra
  "App acumulado: X km · Odómetro real: Y km · Diferencia: ±Z km".
- Inicio o Estadísticas: tile con el odómetro para consulta rápida.

**Criterios de aceptación:**
- El valor persiste y se compara con el acumulado de la app en km.

---

## 3. Cambios de esquema / migración

| Tabla | Cambio | Motivo |
|---|---|---|
| `maintenance` | `interval_days` (nullable), `last_done_at` (nullable) | Intervalo por tiempo y fecha de última ejecución (WS4) |
| `settings` | nuevas claves `odometerKm`, `odometerAt` | WS6 (key/value, sin migración) |

Generar con `npx drizzle-kit generate` y validar migración sobre datos previos.

---

## 4. Verificación

- `npm run typecheck` → 0 errores.
- `npm run lint` → 0 errores / 0 avisos.
- `npm test` → suites existentes + nuevos tests (WS1/WS4) en verde.
- Prueba manual en dispositivo (build preview) de: registrar viaje manual,
  calibrar con tramo corto, modales, mantenimiento y odómetro.

---

## 5. Commits propuestos (uno por frente, tras validar)

1. `feat(trip): registrar viajes manuales sin viaje en curso persistente`
2. `feat(calibrate): permitir calibrar con cualquier tramo`
3. `fix(settings): igualar espaciado del pie y separar la última card`
4. `feat(maintenance): explicación, intervalos por tiempo, edición y progreso`
5. `feat(ui): diálogos con el estilo de la app en lugar de Alert`
6. `feat(odometer): registrar y contrastar los km totales del vehículo`

---

## 6. Checklist de tareas

- [ ] WS1 `logManualTrip` + `TripConditionsModal` + `index.tsx` + `trip.tsx`
- [ ] WS2 Calibración con cualquier tramo
- [ ] WS3 Espaciado de Ajustes (pie + última card)
- [ ] WS4 Mantenimiento (datos, migración, UI, presets)
- [ ] WS5 `DialogProvider` + reemplazo de todos los `Alert.alert`
- [ ] WS6 Odómetro del vehículo
- [ ] typecheck / lint / tests en verde
- [ ] Revisión humana y commit por frente
