# Spec — Autonomía por marcha y peso (modelo híbrido)

- **Fecha:** 2026-12-08
- **Estado:** Aprobado (pendiente de implementación)
- **Área:** Dominio de autonomía + captura de viaje + Inicio + datos/respaldo

---

## 1. Objetivo

Dejar de tratar la autonomía como un único número. Incorporar **peso (carga)** y
**velocidad/marcha** de cada viaje para calcular una autonomía **por condiciones**,
y mostrar en Inicio los **km restantes** según la **marcha** y el **peso** elegidos.

Ejemplo del resultado esperado:

> En 1ª, solo → 30 km restantes · en 1ª, 2 personas → 15 km restantes.

El efecto del peso y de la velocidad sale de un **modelo híbrido**: una base
**física** (a partir de las especificaciones del vehículo) anclada a la autonomía
**real** medida en la Prueba de autonomía, y **corregida con los viajes** reales.

---

## 2. Decisiones confirmadas

1. **Modelo:** híbrido (física + datos propios). Da resultados desde el día 1 y
   mejora con el uso.
2. **Velocidad:** dual, **como los km** → automática por **GPS** (bandas) y
   **manual** (marcha/velocidad tecleada).
3. **Peso:** **presets rápidos + kg exactos**.
4. **Datos del vehículo:** tara, peso del conductor/pasajeros, batería (V y Ah) y
   motor (W + velocidad máxima).
5. **Mostrar:** en **Inicio**, junto al anillo, dos filas de **chips** (marcha y
   peso); el valor del anillo cambia según la combinación elegida. **No** hay
   tabla aparte.
6. **Dónde se introducen los datos del vehículo:** **onboarding** (inicial),
   **Prueba de autonomía** (fija condiciones) y **Ajustes** (edición), sobre un
   **único formulario** para garantizar paridad.
7. **Estilo:** el nuevo UI reutiliza los componentes y el acabado **glass +
   neumorfismo** existentes (`Chip`, `Card`, `Btn`).

---

## 3. Modelo de autonomía (dominio puro)

Nuevo módulo `src/domain/consumption.ts`, sin dependencias de UI/DB (testeable).

### 3.1 Consumo normalizado respecto a la referencia

El consumo específico (Wh/km) crece con el cuadrado de la velocidad (arrastre) y
linealmente con el peso total (rodadura):

```
k(v, m) = k₀ · [ 1 + β·((v/v₀)² − 1) + γ·(m/m₀ − 1) ]
```

- `v₀, m₀` = **condiciones de referencia** (las de la Prueba de autonomía; por
  defecto, marcha media y peso del conductor).
- `k₀` = consumo de referencia. Se deriva de `rangeKm` (autonomía medida):
  `k₀ = E_util / rangeKm`, con `E_util = V·Ah·(1 − reserve)`.
- `β` = fracción del consumo atribuible al **arrastre** (≈ 0.2–0.4).
- `γ` = fracción del consumo atribuible al **peso** (≈ 0.3–0.5).

La autonomía total a condiciones `(v, m)`:

```
range(v, m) = rangeKm · k₀ / k(v, m)
```

Km restantes (usa la energía ya consumida del ciclo — `kmTotal`):

```
remaining(v, m) = max(0, usable(v, m) − kmDesdeCarga)
usable(v, m)    = range(v, m) · (1 − reserve)
```

### 3.2 Coeficientes iniciales desde las especificaciones

- `β` y `γ` arrancan con valores por defecto razonables y se afinan a partir de las
  specs (motor, vel. máxima, tara) en un rango acotado. Si faltan specs, se usan
  los valores por defecto → el modelo **equivale al comportamiento actual**
  (`range(v,m) ≈ rangeKm`).
- La **marcha** se traduce a velocidad `v` con `gears:[{name, speedKmh}]` de la
  info del vehículo.

### 3.3 Corrección empírica (EMA por banda)

Para cada viaje cerrado con condiciones conocidas `(v, m, km, energía consumida)`
se obtiene una `measured = rangeObservada`. Se corrige por banda con una EMA
(`alpha = 0.3`), en el mismo espíritu que el actual `updateRange`.

- **Banda de velocidad:** contenedor por rango de km/h.
- **Banda de peso:** contenedor por preset/kg.

Se guarda un factor corrector por banda que multiplica la predicción física.

### 3.4 API pública del módulo (propuesta)

```ts
type Conditions = { speedKmh: number; weightKg: number };

// Coeficientes derivados de specs + correcciones empíricas.
type ModelParams = { beta: number; gamma: number; ref: Conditions; k0: number };

rangeAt(p: ModelParams, c: Conditions, rangeKm: number): number;
remainingAt(p: ModelParams, c: Conditions, rangeKm: number, reserve: number, kmSinceCharge: number): number;
nextParams(p: ModelParams, sample: { c: Conditions; rangeObserved: number }): ModelParams;
```

---

## 4. Modelo de datos

### 4.1 `settings` (clave-valor ya flexible)

Se añaden claves a `AppSettings` + `DEFAULTS` en
`src/data/repositories/settingsRepo.ts`:

| Clave | Tipo | Default |
|---|---|---|
| `vehicleTareKg` | number | 0 (desconocido) |
| `riderKg` | number | 75 |
| `paxKg` | number | 75 |
| `batteryVoltage` | number | 0 |
| `batteryAh` | number | 0 |
| `motorW` | number | 0 |
| `topSpeedKmh` | number | 0 |
| `gears` | `{ name: string; speedKmh: number }[]` | `[{1ª,15},{2ª,25},{3ª,38}]` |
| `weightPresets` | `{ label: string; kg: number }[]` | `[Solo ~75, 2 personas ~150, Con carga ~190]` |
| `selectedGear` | number (índice) | 0 |
| `selectedWeight` | number (índice) | 0 |
| `rangeModel` | `{ beta, gamma, ref, k0 }` | derivado |

### 4.2 `trips` — nuevas columnas (migración drizzle)

| Columna | Tipo | Notas |
|---|---|---|
| `weightKg` | real, nullable | peso total del viaje |
| `gear` | text, nullable | marcha (manual) |
| `speedBands` | text, nullable (JSON) | histograma km por banda (GPS) |

Datos previos quedan `NULL` → usan el modelo base.

### 4.3 `calibrations` — nuevas columnas (migración drizzle)

| Columna | Tipo | Notas |
|---|---|---|
| `weightKg` | real, nullable | condiciones de la prueba |
| `gear` | text, nullable | condiciones de la prueba |

Estas condiciones son lo que **ancla** el modelo en `(v₀, m₀)`.

---

## 5. Captura de datos

### 5.1 Formulario único "Vehículo"

Un único formulario (componente reutilizable) con: tara, pesos, batería (V/Ah),
motor (W + vel. máxima) y **marchas** (nombre + velocidad). Tres puntos de
entrada que leen/escriben las **mismas** claves de `settings`:

- **Onboarding** (`src/app/onboarding.tsx`): nuevo paso "Vehículo" (7 → 8 pasos),
  con posibilidad de omitir (usa defaults).
- **Prueba de autonomía** (`src/app/range-test.tsx`): editar specs y, al calcular,
  registrar **condiciones** de la prueba (marcha/velocidad y peso) en
  `calibrations`.
- **Ajustes** (`src/app/(tabs)/settings.tsx`): sección "Vehículo".

### 5.2 Cierre de viaje (`src/app/trip.tsx`)

Hoy el modal solo pide "Km recorridos" (y solo en modo manual). Se amplía a un
**paso de cierre** que pide:

- **Peso:** chips de presets + campo de kg exactos.
- **Velocidad:** automática (bandas GPS, ya medidas durante el viaje) o manual
  (chip de marcha / velocidad tecleada).

Los valores se guardan en `trips` al cerrar.

### 5.3 Editar viaje (`src/app/trip-edit.tsx`)

Editar peso y marcha/velocidad de un viaje ya cerrado.

### 5.4 Bandas de velocidad por GPS (tracking)

En `src/platform/tracking/engine.ts`, durante un viaje activo, además de la
distancia y `maxSpeedKmh`, acumular **km por banda** (histograma) usando la
velocidad fiable (`reliableSpeedKmh`, ya existente). Se persiste en
`trips.speedBands` al cerrar. Solo aplica en modo GPS.

---

## 6. Inicio (`src/app/(tabs)/index.tsx`)

Bajo el anillo (`RangeGauge`), añadir **dos filas de chips**:

- **Fila marcha:** una chip por `gears` (1ª/2ª/3ª).
- **Fila peso:** una chip por `weightPresets`.

Al cambiar la selección, se recalculan `remainingAt(...)` y `usable(...)` y el
anillo + el texto "Útil X km de Y" muestran el valor de esa combinación.

- La selección (`selectedGear`, `selectedWeight`) se persiste en `settings`.
- Estilo: `Chip` existente (glass + neumorfismo), sin estilos nuevos.
- `useRange()` (`src/state/queries.ts`) se generaliza para aceptar las condiciones
  seleccionadas y devolver `left`/`usable` de esa combinación.

---

## 7. Exportación y respaldo (paridad total)

- **CSV de viajes** (`src/data/export/backup.ts`): añadir columnas
  `peso_kg, marcha, bandas`.
- **Respaldo JSON:** ya hace `select *` de `trips` → incluye las columnas nuevas
  automáticamente. Actualizar `isValidBackup` si aplica y probar import/export con
  los campos nuevos.
- La info del vehículo se respalda vía `settings` (ya incluida).

---

## 8. Casos límite

- **Sin specs del vehículo:** el modelo equivale al `rangeKm` actual (sin cambio de
  comportamiento).
- **Viajes previos sin condiciones:** usan el modelo base (no aportan corrección).
- **Modo manual:** no hay bandas GPS → la velocidad/marcha es la tecleada.
- **Peso 0/desconocido:** se usa `riderKg` por defecto.
- **Marcha con velocidad 0:** se ignora en la tabla de sensibilidad.
- **Reserva = 0–50 %** (validación existente).

---

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Migración SQLite (columnas nuevas) | Nullable + migración drizzle probada antes de tocar repos |
| Modelo físico mal calibrado al inicio | Valores por defecto conservadores + corrección EMA con el uso |
| Múltiples puntos de entrada divergen | Un único formulario y claves compartidas |
| Rendimiento GPS (bandas) | Acumulación O(1) por lote, sin trabajo extra en render |

---

## 10. No-objetivos

- No se introduce una pantalla/tabla nueva de resultados (se resuelve en Inicio).
- No se modela la degradación de la batería por edad/temperatura.
- No se hace un motor de calibración estadística avanzada (solo EMA por banda).

---

## 11. Criterios de aceptación

1. El dominio `consumption.ts` calcula `rangeAt`/`remainingAt` y se corrige con
   muestras; **tests en verde** (TDD para la lógica de datos).
2. Migración drizzle aplicada sin pérdida de datos; viajes previos intactos.
3. Info del vehículo editable desde onboarding, Prueba de autonomía y Ajustes,
   **desde la misma fuente**.
4. Cierre de viaje pide peso y marcha/velocidad (auto y manual); se guardan.
5. Inicio muestra chips de marcha y peso; el anillo refleja la combinación.
6. Export CSV y respaldo JSON incluyen los campos nuevos, con **paridad**.
7. `npm run typecheck`, `npm run lint` y `npm test` en **verde** (0 errores/avisos).

---

## 12. Plan por etapas (commit + OK por etapa)

1. **Dominio:** `consumption.ts` + tests (modelo, coeficientes, EMA por banda). Sin UI.
2. **Datos:** claves de `settings`, migración drizzle (`trips`, `calibrations`),
   repos, `queries.ts`, export CSV/respaldo + tests.
3. **Captura:** formulario "Vehículo" reutilizable + onboarding + Ajustes +
   Prueba de autonomía (condiciones) + cierre de viaje + editar viaje.
4. **Inicio:** chips de marcha/peso reactivos al anillo.
5. **Verificación final:** typecheck + lint + tests en verde.
