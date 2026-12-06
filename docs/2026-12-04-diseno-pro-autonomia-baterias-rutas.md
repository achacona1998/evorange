# EvoRange — Diseño: autonomía inteligente, multi-batería, rutas y experiencia pro

- **Fecha:** 4 de diciembre de 2026
- **Estado:** Propuesta, pendiente de aprobación
- **Basado en:** Spec_EvoRange_App.pdf v1.0, EvoRange_Arquitectura_ReactNative_Expo.pdf y el estado actual del código (iteración glassmorphism ya cerrada).
- **Plataforma:** React Native + Expo (SDK 58), TypeScript, Android primero.

---

## 1. Objetivo de esta iteración

Convertir los datos que la app ya captura (cargas, viajes, calibraciones) en **inteligencia útil** y añadir las funciones "pro" que un usuario de e-bike realmente aprovecha:

1. **Autonomía inteligente** — estimación con intervalo de confianza, detección de degradación de la batería y respuesta a "¿me alcanza para volver?".
2. **Multi-batería / multi-pack** — varias baterías, salud y ciclos por pack, autonomía combinada.
3. **Rutas y elevación** — guardar el trazado GPS, ver el recorrido en un mapa, perfil de elevación y exportar a GPX.
4. **Experiencia y mantenimiento** — notificación de viaje actualizable, mantenimiento proactivo con avisos y costo por km.

## 2. Alcance

**Dentro:** los cuatro bloques anteriores, implementados por capas (dominio puro → datos → plataforma → UI).

**Opcional / fase posterior (requiere nativos o credenciales):**
- Integración con **Strava** (OAuth + secreto de cliente → requiere un proxy/backend).
- Export **FIT** (binario; el GPX cubre el 90 % de los casos).
- **Widget de pantalla de inicio** (código nativo Android).
- **Heatmap de rutas** frecuentes (necesita el histórico de trazados ya grabado primero).

**Fuera de alcance:** lectura del BMS/controlador, telemetría en la nube, cuentas de usuario, i18n, iOS como objetivo primario.

---

## 3. Autonomía inteligente

### 3.1 Intervalo de confianza
Hoy la autonomía es un único número (`settings.rangeKm`). Con las muestras de `calibrations` ya registradas, se puede dar una **banda** (ej. `52–61 km`) que comunica cuán fiable es la estimación.

- Nuevo módulo puro `src/domain/estimate.ts`:
  - `rangeBand(samples, fallback)` → `{ point, low, high, n, confidence }` usando **media ponderada por recencia** (vida media configurable, 30 días) y desviación típica de las muestras recientes.
  - Sin muestras suficientes (n = 0) devuelve `{ point: fallback, low, high }` con banda ancha (baja confianza).
- La UI muestra el punto y, debajo, el rango; el color del `Bar` sigue usando `pct`.
- **Decisión:** se mantiene `rangeKm` como valor de referencia (compatibilidad con el respaldo y el motor de umbrales). `estimate.ts` sólo lo **refina visualmente**; no lo sobreescribe.

### 3.2 Degradación de la batería (salud)
La autonomía cae con los ciclos. Se compara la autonomía **actual** frente a un **baseline**.

- `batteryHealth(samples, baselineKm)` → `{ baselineKm, currentKm, pct, status }` con `status ∈ {good, watch, degraded}`:
  - `good` ≥ 90 % del baseline, `watch` 80–90 %, `degraded` < 80 %.
- Baseline: se fija en `settings` (`rangeBaseline` por batería) la **primera calibración fiable** (o la media de las 3 primeras) y no se mueve salvo que el usuario lo reinicie.
- Aviso opt-in cuando se cruza a `watch`/`degraded` (notificación `range`, como los umbrales).

### 3.3 "¿Me alcanza para volver?"
- El usuario fija en Ajustes una **ubicación de casa** (`homeLat`, `homeLon`) o la toma del último fix válido conocido.
- Módulo puro `src/domain/reach.ts`:
  - `canReach(remainingKm, distanceKm, marginPct = 0.15)` → `{ ok, needed, spareKm }` con `needed = distanceKm × (1 + margen)`.
  - Reutiliza `haversineKm` de [distance.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/domain/distance.ts) para la distancia en línea recta casa ↔ posición actual.
- UI: botón en Inicio y en Viaje que responde Sí/No con el margen y los km de sobra.

---

## 4. Multi-batería / multi-pack

### 4.1 Modelo
Nueva tabla **`batteries`**:

| campo | tipo | notas |
|---|---|---|
| `id` | integer PK auto | |
| `name` | text | "Original 48V", "Repuesto" |
| `capacityWh` | real (null) | opcional, para Wh/km |
| `rangeBaselineKm` | real (null) | baseline de salud por pack |
| `createdAt` | integer | |
| `retiredAt` | integer (null) | baja lógica |

Cambios de esquema:
- `charges.batteryId` (integer, **nullable**, FK → `batteries.id`) — nullable para no romper datos existentes.
- `calibrations.batteryId` (integer, nullable) — la salud y la tendencia se calculan **por pack**.
- `settings.activeBatteryId` — pack montado actualmente.

### 4.2 Repositorio y lógica
- `src/data/repositories/batteryRepo.ts`: listar, crear, renombrar, jubilar, fijar activa, y `batteryStats(id)` (km totales, nº de cargas, autonomía actual vía `estimate.ts`).
- Al **iniciar un viaje** con auto-viaje, la carga abierta hereda la `activeBatteryId`.
- Al **crear una carga** manualmente, se asocia la batería activa; el usuario puede cambiarla en el detalle de la carga.

### 4.3 UI
- Nueva pantalla `src/app/batteries.tsx`: tarjetas por pack (salud, km, última carga), botón "Marcar como activa", jubilar, y alta de nuevo pack.
- Inicio y Viaje muestran la batería activa.
- Respaldo: `exportBackup`/`importBackup` incluyen `batteries` (versión de formato **2**, con migración de respaldos v1).

---

## 5. Rutas y elevación

### 5.1 Grabación del trazado
Hoy el motor solo acumula distancia; **no guarda los puntos**. Se añade la tabla **`track_points`**:

| campo | tipo |
|---|---|
| `id` | integer PK auto |
| `tripId` | integer FK → trips.id |
| `ts` | integer |
| `lat`, `lon` | real |
| `alt` | real (null) |
| `speedKmh` | real (null) |

- El **motor** (`ingest`) inserta puntos con **poda** para no inflar la base: sólo si ha pasado ≥ 3 s **o** se ha movido ≥ 15 m respecto al último guardado, y descartando fixes poco fiables (`acc > maxAccM`).
- Retención: máximo ~5 000 puntos por viaje; por encima, se descarta 1 de cada 2 (diezmado) para mantener el tamaño.

### 5.2 Elevación
- Nuevo módulo puro `src/domain/elevation.ts`: `elevationGain(points, minDeltaM = 1)` → `{ gain, loss }`, con suavizado para ignorar el ruido del GPS/barómetro.
- `trips` gana columnas `elevGainM` y `elevLossM` (nullable) que el motor rellena al cerrar el viaje.

### 5.3 Mapa y perfil
- Nueva pantalla `src/app/route.tsx` (recibe `tripId`): `MapView` con la `Polyline` del trazado y marcadores de inicio/fin, más un **perfil de elevación** dibujado con `View`s (mini-área) sin librerías de charts.
- Dependencia nueva: **`react-native-maps`** (via `npx expo install`). **Requiere build de desarrollo** (`npx expo run:android`); no funciona en Expo Go.
- Acceso desde Historial y Viaje.

### 5.4 Exportar a GPX
- `src/data/export/gpx.ts`: genera un GPX 1.1 (`<trkpt lat lon><ele><time>`) desde `track_points`, lo escribe con `expo-file-system` y lo comparte con `expo-sharing` (mismo patrón que el CSV).
- FIT y Strava quedan como fase opcional.

---

## 6. Experiencia y mantenimiento

### 6.1 Notificación de viaje actualizable
- Mientras hay viaje activo, se **republica** una notificación con identificador fijo `evorange-trip` (misma `id` ⇒ Android la reemplaza) con km recorridos y autonomía restante.
- **Limitación (documentada):** `expo-notifications` no expone notificaciones "sticky/ongoing"; el "en vivo" real lo da el *foreground service* de `expo-location`. Se refresca con **throttle** (cada ~0,5 km o 30 s) para no saturar.
- Función `updateTripNotification(km, leftKm)` en `src/platform/notifications.ts`.

### 6.2 Mantenimiento proactivo y costos
- Ya existe el cálculo "faltan X km" en [maintenance.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/maintenance.tsx). Se añade:
  - **Dominio puro** `src/domain/maintenance.ts`: `dueStatus(lastDoneKm, intervalKm, odoKm)` → `{ remainingKm, overdue, dueSoon }` (testeable).
  - **Historial + costos**: nueva tabla `maintenance_log` (`id, itemId, at, km, cost, notes`). Al "marcar hecho" se escribe una entrada con km y costo opcional.
  - **Aviso automático**: al cerrar un viaje, si algún ítem cruzó su intervalo, se dispara una notificación (canal `maintenance`).
- **Costo por km**: en Ajustes, `costPerFullCharge` (€ por carga completa). `costPerKm = costPerFullCharge / (km medios por carga)` + costos de mantenimiento / km totales. Se muestra en Estadísticas.

### 6.3 Widget
Fuera de este plan (requiere módulo nativo). Se documenta como idea futura.

---

## 7. Arquitectura de archivos

**Nuevos**
- Dominio: `src/domain/estimate.ts`, `src/domain/reach.ts`, `src/domain/elevation.ts`, `src/domain/maintenance.ts` (+ sus `__tests__`).
- Datos: `src/data/repositories/batteryRepo.ts`, `src/data/repositories/trackRepo.ts`, `src/data/export/gpx.ts`.
- UI: `src/app/batteries.tsx`, `src/app/route.tsx`.
- Migración Drizzle nueva en `drizzle/`.

**Modificados**
- `src/data/db/schema.ts` (`batteries`, `track_points`, `maintenance_log`; columnas nuevas).
- `src/data/repositories/chargeRepo.ts` (asociar batería; guardar puntos), `maintenanceRepo.ts` (log/costos), `settingsRepo.ts` (`activeBatteryId`, `homeLat/Lon`, `costPerFullCharge`, `rangeBaseline`).
- `src/platform/tracking/engine.ts` (grabar puntos + elevación), `notifications.ts` (notificación de viaje + mantenimiento).
- `src/data/export/backup.ts` (versión 2 + `batteries`), `src/state/queries.ts` (hooks nuevos).
- `src/app/(tabs)/index.tsx`, `stats.tsx`, `settings.tsx`, `history.tsx`, `src/app/trip.tsx`, `calibrate.tsx`, `maintenance.tsx`.
- `package.json` (`react-native-maps`), `app.json` (permiso/widget si aplica).

---

## 8. Validación

- Tests de dominio puros en verde (`estimate`, `reach`, `elevation`, `maintenance` + los existentes).
- `npm run typecheck` con 0 errores.
- Dispositivo/emulador con **build de desarrollo**: mapa y trazado, perfil de elevación, notificación de viaje, avisos de mantenimiento, multi-batería y respaldo v2.
- Verificación de que el respaldo v1 **migra** a v2 sin perder datos.

## 9. Riesgos

- **`react-native-maps`** exige build de desarrollo y suma peso nativo → se aísla en `route.tsx`; el resto de la app no depende de él.
- **Crecimiento de `track_points`** → poda + diezmado + retención por viaje.
- **Notificación "en vivo"** limitada por el SO → se documenta y se refresca con throttle.
- **Migración irreversible** del esquema → columnas nuevas nullable y respaldo v1→v2 para proteger datos.
- **Datos GPS ruidosos** para la elevación → suavizado con umbral mínimo.

## 10. Fuera de alcance (futuras iteraciones)

- Strava, export FIT, widget de inicio, heatmap de rutas, sincronización en la nube, modo presentación, i18n, lectura BMS/voltaje.
