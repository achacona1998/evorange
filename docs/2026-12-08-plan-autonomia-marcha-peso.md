# Plan de implementación — Autonomía por marcha y peso

> **Para agentes:** ejecutar este plan tarea por tarea. Los pasos usan casillas
> (`- [ ]`). Respeta la regla del proyecto: **no se hace commit ni push sin el OK
> explícito del usuario**. Los pasos "Checkpoint" piden ese OK antes del commit.

**Goal:** Introducir peso (carga) y velocidad/marcha en cada viaje y mostrar en
Inicio la autonomía restante según la marcha y el peso elegidos, con un modelo
híbrido (física + corrección empírica).

**Architecture:** La lógica de autonomía vive en un dominio puro y testeable
(`src/domain/consumption.ts`). La persistencia usa `settings` (clave-valor), y
nuevas columnas nullable en `trips`/`calibrations` vía migración drizzle. La UI
solo renderiza y reutiliza los componentes `Chip`/`Card`/`Btn` (glass +
neumorfismo).

**Tech Stack:** React Native 0.88 + Expo 58, TypeScript, drizzle-orm (expo-sqlite),
@tanstack/react-query, jest (jest-expo).

**Spec origen:** `docs/specs/2026-12-08-autonomia-marcha-peso-design.md`.

---

## Mapa de archivos

- **Crear** `src/domain/consumption.ts` — modelo de autonomía (puro).
- **Crear** `src/domain/speedBands.ts` — histograma de km por banda de velocidad.
- **Crear** `src/domain/__tests__/consumption.test.ts`
- **Crear** `src/domain/__tests__/speedBands.test.ts`
- **Crear** `src/ui/VehicleForm.tsx` — formulario único de datos del vehículo.
- **Modificar** `src/data/repositories/settingsRepo.ts` — claves nuevas + `DEFAULTS`.
- **Modificar** `src/data/db/schema.ts` — columnas nuevas.
- **Regenerar** `drizzle/0001_*.sql`, `drizzle/meta/*`, `drizzle/migrations.js`.
- **Modificar** `src/data/repositories/chargeRepo.ts` — condiciones en viajes y calibraciones.
- **Modificar** `src/state/queries.ts` — `useRange` por condiciones.
- **Modificar** `src/data/export/backup.ts` — CSV con columnas nuevas.
- **Modificar** `src/platform/tracking/engine.ts` — acumular bandas de velocidad.
- **Modificar** `src/app/onboarding.tsx` — paso "Vehículo" (7 → 8).
- **Modificar** `src/app/(tabs)/settings.tsx` — sección "Vehículo".
- **Modificar** `src/app/range-test.tsx` — condiciones de la prueba.
- **Modificar** `src/app/trip.tsx` — cierre con peso y marcha.
- **Modificar** `src/app/trip-edit.tsx` — editar peso y marcha.
- **Modificar** `src/app/(tabs)/index.tsx` — chips de marcha y peso.

---

# Etapa 1 — Dominio (sin UI)

## Task 1: Modelo de autonomía `consumption.ts`

**Files:**
- Create: `src/domain/consumption.ts`
- Test: `src/domain/__tests__/consumption.test.ts`

- [ ] **Step 1: Escribir el test que falla**

```ts
// src/domain/__tests__/consumption.test.ts
import {
  DEFAULT_STATE,
  bandKey,
  consumptionRatio,
  correctedRange,
  nextCorrections,
  rangeAt,
  remainingAt,
  resolveParams,
  usableAt,
} from "../consumption";

const REF = { speedKmh: 25, weightKg: 75 };

test("en las condiciones de referencia la autonomía no cambia", () => {
  expect(rangeAt(DEFAULT_STATE, REF, 60)).toBeCloseTo(60);
});

test("el ratio en la referencia es 1", () => {
  expect(consumptionRatio(DEFAULT_STATE, REF)).toBeCloseTo(1);
});

test("más peso reduce la autonomía", () => {
  // gamma=0.4, m0=75 → 150 kg ⇒ ratio = 1 + 0.4·(2−1) = 1.4
  expect(rangeAt(DEFAULT_STATE, { speedKmh: 25, weightKg: 150 }, 60)).toBeCloseTo(
    60 / 1.4,
  );
});

test("menos velocidad aumenta la autonomía", () => {
  // beta=0.3, v0=25, v=15 ⇒ 1 + 0.3·((15/25)²−1) = 0.808
  const r = rangeAt(DEFAULT_STATE, { speedKmh: 15, weightKg: 75 }, 60);
  expect(r).toBeCloseTo(60 / 0.808);
});

test("el ratio nunca baja de 0.1", () => {
  expect(consumptionRatio(DEFAULT_STATE, { speedKmh: 0, weightKg: 100000 })).toBe(
    0.1,
  );
});

test("usable y remaining aplican la reserva", () => {
  expect(usableAt(DEFAULT_STATE, REF, 60, 0.15)).toBeCloseTo(51);
  expect(remainingAt(DEFAULT_STATE, REF, 60, 0.15, 80)).toBe(0);
  expect(remainingAt(DEFAULT_STATE, REF, 60, 0.15, 20)).toBeCloseTo(31);
});

test("bandKey agrupa por bandas de 10 km/h y 25 kg", () => {
  expect(bandKey({ speedKmh: 24, weightKg: 74 })).toBe("v20_m75");
});

test("correctedRange aplica el factor de la banda", () => {
  const state = { ...DEFAULT_STATE, corrections: { v25_m75: 0.5 } };
  expect(correctedRange(state, REF, 60)).toBeCloseTo(30);
});

test("nextCorrections actualiza la banda con EMA (alpha 0.5)", () => {
  const out = nextCorrections(DEFAULT_STATE, 60, { c: REF, rangeObserved: 30 }, 0.5);
  // ratio observado = 30/60 = 0.5; prev=1 ⇒ 0.5·1 + 0.5·0.5 = 0.75
  expect(out.v25_m75).toBeCloseTo(0.75);
});

test("nextCorrections ignora muestras no positivas", () => {
  expect(nextCorrections(DEFAULT_STATE, 60, { c: REF, rangeObserved: 0 })).toEqual(
    {},
  );
});

test("resolveParams usa beta por defecto sin spec de velocidad", () => {
  expect(resolveParams(0, REF).beta).toBeCloseTo(DEFAULT_STATE.beta);
});

test("resolveParams acota beta con la velocidad máxima del vehículo", () => {
  expect(resolveParams(60, REF).beta).toBeGreaterThan(DEFAULT_STATE.beta);
  expect(resolveParams(100000, REF).beta).toBeLessThanOrEqual(0.45);
});
```

- [ ] **Step 2: Ejecutar el test y verificar que falla**

Run: `npm test -- consumption`
Expected: FAIL — no se encuentra `../consumption`.

- [ ] **Step 3: Implementar el módulo**

```ts
// src/domain/consumption.ts
import { usableRange } from "./range";

/** Condiciones de uso de un viaje. */
export type Conditions = { speedKmh: number; weightKg: number };

/** Parámetros del modelo físico (base). */
export type ModelParams = {
  /** Fracción del consumo atribuible al arrastre (velocidad). */
  beta: number;
  /** Fracción del consumo atribuible al peso (rodadura). */
  gamma: number;
  /** Condiciones de referencia (las de la Prueba de autonomía). */
  ref: Conditions;
};

/** Estado persistible del modelo: parámetros + correcciones empíricas por banda. */
export type ModelState = ModelParams & {
  corrections: Record<string, number>;
};

export const DEFAULT_STATE: ModelState = {
  beta: 0.3,
  gamma: 0.4,
  ref: { speedKmh: 25, weightKg: 75 },
  corrections: {},
};

/**
 * Consumo relativo a la referencia (k(v,m)/k₀).
 * Crece con el cuadrado de la velocidad y linealmente con el peso.
 * Acotado a un mínimo de 0.1 para no disparar la autonomía.
 */
export function consumptionRatio(p: ModelParams, c: Conditions): number {
  const v = Math.max(c.speedKmh, 1);
  const v0 = Math.max(p.ref.speedKmh, 1);
  const m = Math.max(c.weightKg, 1);
  const m0 = Math.max(p.ref.weightKg, 1);
  const r = 1 + p.beta * ((v / v0) ** 2 - 1) + p.gamma * (m / m0 - 1);
  return Math.max(r, 0.1);
}

/** Autonomía total (km) bajo condiciones c, dada la autonomía medida. */
export const rangeAt = (p: ModelParams, c: Conditions, rangeKm: number): number =>
  rangeKm / consumptionRatio(p, c);

/** Autonomía útil (con reserva) bajo condiciones c. */
export const usableAt = (
  p: ModelParams,
  c: Conditions,
  rangeKm: number,
  reserve: number,
): number => usableRange(rangeAt(p, c, rangeKm), reserve);

/** Km restantes bajo condiciones c tras recorrer kmSinceCharge. */
export const remainingAt = (
  p: ModelParams,
  c: Conditions,
  rangeKm: number,
  reserve: number,
  kmSinceCharge: number,
): number => Math.max(0, usableAt(p, c, rangeKm, reserve) - kmSinceCharge);

/** Clave de banda combinada (velocidad 10 km/h × peso 25 kg). */
export function bandKey(c: Conditions): string {
  const v = Math.max(0, Math.round(c.speedKmh / 10) * 10);
  const m = Math.max(0, Math.round(c.weightKg / 25) * 25);
  return `v${v}_m${m}`;
}

/** Autonomía con corrección empírica de la banda correspondiente. */
export function correctedRange(
  state: ModelState,
  c: Conditions,
  rangeKm: number,
): number {
  const base = rangeAt(state, c, rangeKm);
  const f = state.corrections[bandKey(c)] ?? 1;
  return base * f;
}

/** Actualiza la corrección de banda con una muestra observada (EMA). */
export function nextCorrections(
  state: ModelState,
  rangeKm: number,
  sample: { c: Conditions; rangeObserved: number },
  alpha = 0.3,
): Record<string, number> {
  const predicted = rangeAt(state, sample.c, rangeKm);
  if (predicted <= 0 || sample.rangeObserved <= 0) return state.corrections;
  const ratio = sample.rangeObserved / predicted;
  const key = bandKey(sample.c);
  const prev = state.corrections[key] ?? 1;
  return { ...state.corrections, [key]: (1 - alpha) * prev + alpha * ratio };
}

/**
 * Deriva los parámetros base. β se afina con la velocidad máxima del vehículo
 * (más velocidad ⇒ más arrastre relativo) dentro de un rango acotado; sin spec
 * de velocidad se usa el valor por defecto.
 */
export function resolveParams(topSpeedKmh: number, ref: Conditions): ModelParams {
  const beta =
    topSpeedKmh > 0
      ? Math.min(0.45, Math.max(0.15, 0.2 + topSpeedKmh / 250))
      : DEFAULT_STATE.beta;
  return { beta, gamma: DEFAULT_STATE.gamma, ref };
}
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `npm test -- consumption`
Expected: PASS (13 tests).

- [ ] **Step 5: Typecheck y lint**

Run: `npm run typecheck` → sin errores.
Run: `npm run lint` → 0 errores / 0 avisos.

- [ ] **Step 6: Checkpoint (commit tras OK del usuario)**

Proponer al usuario: `feat(domain): modelo híbrido de autonomía por marcha y peso`.
No commitear hasta su confirmación.

---

## Task 2: Bandas de velocidad `speedBands.ts`

**Files:**
- Create: `src/domain/speedBands.ts`
- Test: `src/domain/__tests__/speedBands.test.ts`

- [ ] **Step 1: Escribir el test que falla**

```ts
// src/domain/__tests__/speedBands.test.ts
import { addBand, bandOf, parseBands } from "../speedBands";

test("bandOf agrupa en bloques de 10 km/h y satura en 50", () => {
  expect(bandOf(3)).toBe("0");
  expect(bandOf(24)).toBe("20");
  expect(bandOf(50)).toBe("50");
  expect(bandOf(120)).toBe("50");
});

test("addBand acumula km en la banda de la velocidad", () => {
  const b = addBand({}, 24, 1.5);
  expect(b).toEqual({ "20": 1.5 });
});

test("addBand ignora velocidad o km no válidos", () => {
  expect(addBand({}, null, 1)).toEqual({});
  expect(addBand({}, 20, 0)).toEqual({});
});

test("parseBands tolera texto nulo o corrupto", () => {
  expect(parseBands(null)).toEqual({});
  expect(parseBands("no-json")).toEqual({});
  expect(parseBands('{"20":2}')).toEqual({ "20": 2 });
});
```

- [ ] **Step 2: Ejecutar y ver el fallo**

Run: `npm test -- speedBands`
Expected: FAIL — no se encuentra `../speedBands`.

- [ ] **Step 3: Implementar**

```ts
// src/domain/speedBands.ts
/** km acumulados por banda de velocidad, con clave en km/h ("0","10",…,"50"). */
export type SpeedBands = Record<string, number>;

/** Banda (km/h) de una velocidad, en bloques de 10 y saturada en 50. */
export const bandOf = (kmh: number): string =>
  String(Math.min(50, Math.max(0, Math.floor(kmh / 10) * 10)));

/** Suma km a la banda de `kmh` (inmutable). */
export function addBand(
  bands: SpeedBands,
  kmh: number | null,
  km: number,
): SpeedBands {
  if (kmh == null || km <= 0) return bands;
  const k = bandOf(kmh);
  return { ...bands, [k]: (bands[k] ?? 0) + km };
}

/** Convierte el texto persistido en `trips.speedBands` a un objeto. */
export function parseBands(s: string | null): SpeedBands {
  if (!s) return {};
  try {
    const v = JSON.parse(s) as unknown;
    return typeof v === "object" && v !== null ? (v as SpeedBands) : {};
  } catch {
    return {};
  }
}
```

- [ ] **Step 4: Ejecutar y ver el verde**

Run: `npm test -- speedBands`
Expected: PASS (4 tests).

- [ ] **Step 5: Typecheck + lint**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.

- [ ] **Step 6: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(domain): histograma de km por banda de velocidad`.

---

# Etapa 2 — Datos

## Task 3: Claves nuevas en `settings`

**Files:**
- Modify: `src/data/repositories/settingsRepo.ts`

- [ ] **Step 1: Añadir tipos y claves**

Al inicio del archivo, añadir el import del dominio y los tipos auxiliares:

```ts
import { DEFAULT_STATE, type ModelState } from "@/domain/consumption";

/** Marcha con su velocidad típica. */
export type Gear = { name: string; speedKmh: number };
/** Preset de peso rápido. */
export type WeightPreset = { label: string; kg: number };
```

Dentro de `AppSettings` (antes del cierre `};`), añadir:

```ts
  /** Peso del vehículo sin conductor (tara, kg). 0 = desconocido. */
  vehicleTareKg: number;
  /** Peso del conductor (kg). */
  riderKg: number;
  /** Peso de un pasajero (kg). */
  paxKg: number;
  /** Batería: voltaje nominal (V). 0 = desconocido. */
  batteryVoltage: number;
  /** Batería: capacidad (Ah). 0 = desconocido. */
  batteryAh: number;
  /** Motor: potencia (W). 0 = desconocido. */
  motorW: number;
  /** Velocidad máxima del vehículo (km/h). 0 = desconocido. */
  topSpeedKmh: number;
  /** Marchas configuradas. */
  gears: Gear[];
  /** Presets de peso. */
  weightPresets: WeightPreset[];
  /** Índice de la marcha seleccionada en Inicio. */
  selectedGear: number;
  /** Índice del peso seleccionado en Inicio. */
  selectedWeight: number;
  /** Estado del modelo de autonomía (coeficientes + correcciones). */
  rangeModel: ModelState;
```

Dentro de `DEFAULTS` (antes del cierre `};`), añadir:

```ts
  vehicleTareKg: 0,
  riderKg: 75,
  paxKg: 75,
  batteryVoltage: 0,
  batteryAh: 0,
  motorW: 0,
  topSpeedKmh: 0,
  gears: [
    { name: "1ª", speedKmh: 15 },
    { name: "2ª", speedKmh: 25 },
    { name: "3ª", speedKmh: 38 },
  ],
  weightPresets: [
    { label: "Solo", kg: 75 },
    { label: "2 personas", kg: 150 },
    { label: "Con carga", kg: 190 },
  ],
  selectedGear: 0,
  selectedWeight: 0,
  rangeModel: DEFAULT_STATE,
```

- [ ] **Step 2: Verificar**

Run: `npm run typecheck` → 0 errores.
Run: `npm test` → sigue en verde (57+ tests).

- [ ] **Step 3: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(data): claves de vehículo y modelo en settings`.

---

## Task 4: Columnas nuevas + migración drizzle

**Files:**
- Modify: `src/data/db/schema.ts`
- Regenerate: `drizzle/0001_*.sql`, `drizzle/meta/_journal.json`, `drizzle/meta/0001_snapshot.json`, `drizzle/migrations.js`

- [ ] **Step 1: Ampliar las tablas**

En `trips`, tras `edited`:

```ts
  weightKg: real("weight_kg"),
  gear: text("gear"),
  speedBands: text("speed_bands"),
```

En `calibrations`, tras `rangeResult`:

```ts
  weightKg: real("weight_kg"),
  gear: text("gear"),
```

- [ ] **Step 2: Generar la migración**

Run: `npx drizzle-kit generate`
Expected: crea `drizzle/0001_<nombre>.sql` con `ALTER TABLE` y actualiza
`drizzle/meta/`.

- [ ] **Step 3: Verificar el SQL generado y `migrations.js`**

Abrir el `0001_*.sql` nuevo: debe contener `ALTER TABLE \`trips\` ADD \`weight_kg\``,
`ADD \`gear\``, `ADD \`speed_bands\`` y los `ADD` de `calibrations`.
Abrir `drizzle/migrations.js`: debe importar `m0001` y exponerlo en `migrations`.

Si `migrations.js` no incluyó `m0001`, añadirlo a mano:

```js
import journal from './meta/_journal.json';
import m0000 from './0000_furry_mesmero.sql';
import m0001 from './0001_<nombre>.sql';

  export default {
    journal,
    migrations: {
      m0000,
      m0001
    }
  }
```

- [ ] **Step 4: Typecheck**

Run: `npm run typecheck` → 0 errores (los campos nuevos son nullable, no rompen usos).

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(db): columnas de peso, marcha y bandas en trips/calibrations`.

---

## Task 5: Repositorios (condiciones en viajes y calibraciones)

**Files:**
- Modify: `src/data/repositories/chargeRepo.ts`

- [ ] **Step 1: Extender `endTrip` y añadir edición de condiciones**

Reemplazar `endTrip`:

```ts
/** Cierra el viaje activo, guardando opcionalmente sus condiciones. */
export async function endTrip(
  patch?: Partial<{
    weightKg: number | null;
    gear: string | null;
    speedBands: string | null;
  }>,
) {
  await db
    .update(trips)
    .set({ endedAt: Date.now(), ...patch })
    .where(isNull(trips.endedAt));
}
```

Añadir tras `editTripDistance`:

```ts
/** Corrige el peso y la marcha de un viaje ya cerrado. */
export async function setTripConditions(
  id: number,
  patch: { weightKg: number | null; gear: string | null },
) {
  await db.update(trips).set(patch).where(eq(trips.id, id));
}
```

- [ ] **Step 2: Extender `logCalibration`**

```ts
export async function logCalibration(row: {
  at: number;
  chargeId: number | null;
  kmCycle: number;
  fractionUsed: number;
  rangeResult: number;
  weightKg: number | null;
  gear: string | null;
}) {
  await db.insert(calibrations).values(row);
}
```

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`.
Expected: aparecen errores **solo** en `range-test.tsx` (llamada a `logCalibration`
sin los campos nuevos). Se resuelve en la Task 11 (Etapa 3).

> Nota: si prefieres no dejar typecheck en rojo entre etapas, haz la Task 11 en el
> mismo lote antes de ejecutar typecheck.

- [ ] **Step 4: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(data): condiciones de peso y marcha en viajes y calibraciones`.

---

## Task 6: `useRange` por condiciones

**Files:**
- Modify: `src/state/queries.ts`

- [ ] **Step 1: Añadir helper y generalizar `useRange`**

Añadir imports:

```ts
import { correctedRange, type Conditions } from "@/domain/consumption";
import { usableRange } from "@/domain/range";
import type { AppSettings } from "@/data/repositories/settingsRepo";
```

(Quitar el import antiguo `remainingKm, usableRange` si queda sin uso.)

Añadir antes de `useRange`:

```ts
/** Condiciones seleccionadas en Inicio (marcha y peso). */
export function conditionsFromSettings(s: AppSettings): Conditions {
  const g = s.gears[s.selectedGear] ?? s.gears[0];
  const w = s.weightPresets[s.selectedWeight] ?? s.weightPresets[0];
  return { speedKmh: g?.speedKmh || 25, weightKg: w?.kg || s.riderKg };
}
```

Reemplazar `useRange`:

```ts
export function useRange() {
  const { data: s } = useSettings();
  const { data: c } = useCharge();
  if (!s) return null;
  const km = c?.kmTotal ?? 0;
  const cond = conditionsFromSettings(s);
  const total = correctedRange(s.rangeModel, cond, s.rangeKm);
  const usable = usableRange(total, s.reserve);
  return {
    km,
    total,
    usable,
    left: Math.max(0, usable - km),
    pct: usable > 0 ? Math.min(1, km / usable) : 1,
    cond,
  };
}
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`.
Expected: `total` es nuevo; los usos actuales de `r.usable`/`r.left` siguen válidos.

- [ ] **Step 3: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(state): autonomía por condiciones en useRange`.

---

## Task 7: Exportación con columnas nuevas

**Files:**
- Modify: `src/data/export/backup.ts`

- [ ] **Step 1: Ampliar el CSV de viajes**

Reemplazar la cabecera y la fila de `exportCsv`:

```ts
  const rows = ["carga_id,viaje_id,inicio,fin,km,editado,peso_kg,marcha,bandas"];
  for (const t of all)
    rows.push(
      [
        t.chargeId,
        t.id,
        new Date(t.startedAt).toISOString(),
        t.endedAt ? new Date(t.endedAt).toISOString() : "",
        t.distanceKm.toFixed(3),
        t.edited ? 1 : 0,
        t.weightKg ?? "",
        t.gear ? `"${t.gear}"` : "",
        t.speedBands ? `"${t.speedBands.replace(/"/g, '""')}"` : "",
      ].join(","),
    );
```

- [ ] **Step 2: Respado JSON**

No requiere cambios: `exportBackup` usa `select *` y `Backup` usa `$inferInsert`,
por lo que incluye las columnas nuevas automáticamente. Verificar visualmente que
`isValidBackup` sigue siendo válido (no referencia columnas nuevas).

- [ ] **Step 3: Typecheck + lint**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.

- [ ] **Step 4: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(data): exportar peso, marcha y bandas en el CSV`.

---

# Etapa 3 — Captura

## Task 8: Formulario único `VehicleForm`

**Files:**
- Create: `src/ui/VehicleForm.tsx`

- [ ] **Step 1: Crear el componente controlado**

```tsx
import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Card, Muted, s } from "./components";
import { colors, space } from "./theme";
import type { Gear } from "@/data/repositories/settingsRepo";

/** Valores editables de la ficha del vehículo. */
export type VehicleFormValue = {
  vehicleTareKg: number;
  riderKg: number;
  paxKg: number;
  batteryVoltage: number;
  batteryAh: number;
  motorW: number;
  topSpeedKmh: number;
  gears: Gear[];
};

type Strings = Record<string, string>;

const toStr = (v: VehicleFormValue): Strings => ({
  vehicleTareKg: String(v.vehicleTareKg),
  riderKg: String(v.riderKg),
  paxKg: String(v.paxKg),
  batteryVoltage: String(v.batteryVoltage),
  batteryAh: String(v.batteryAh),
  motorW: String(v.motorW),
  topSpeedKmh: String(v.topSpeedKmh),
});

const num = (s: string) => {
  const v = Number(s.replace(",", "."));
  return isFinite(v) && v >= 0 ? v : 0;
};

const input = {
  color: colors.text,
  fontSize: 18,
  borderBottomWidth: 1,
  borderColor: colors.glassBorder,
};

/** Formulario reutilizable de la ficha del vehículo (onboarding/Ajustes/prueba). */
export function VehicleForm({
  value,
  onChange,
}: {
  value: VehicleFormValue;
  onChange: (v: VehicleFormValue) => void;
}) {
  const [f, setF] = useState<Strings>(() => toStr(value));
  const [gears, setGears] = useState<Gear[]>(value.gears);

  const emit = (nextF: Strings, nextGears: Gear[]) =>
    onChange({
      vehicleTareKg: num(nextF.vehicleTareKg),
      riderKg: num(nextF.riderKg),
      paxKg: num(nextF.paxKg),
      batteryVoltage: num(nextF.batteryVoltage),
      batteryAh: num(nextF.batteryAh),
      motorW: num(nextF.motorW),
      topSpeedKmh: num(nextF.topSpeedKmh),
      gears: nextGears,
    });

  const set = (key: keyof Strings) => (text: string) => {
    const nf = { ...f, [key]: text };
    setF(nf);
    emit(nf, gears);
  };
  const setGear = (i: number, patch: Partial<Gear>) => {
    const ng = gears.map((g, j) => (j === i ? { ...g, ...patch } : g));
    setGears(ng);
    emit(f, ng);
  };

  return (
    <>
      <Card>
        <Text style={s.text}>Peso del vehículo (tara, kg)</Text>
        <TextInput value={f.vehicleTareKg} onChangeText={set("vehicleTareKg")} keyboardType="numeric" style={input} />
        <Text style={s.text}>Peso del conductor (kg)</Text>
        <TextInput value={f.riderKg} onChangeText={set("riderKg")} keyboardType="numeric" style={input} />
        <Text style={s.text}>Peso por pasajero (kg)</Text>
        <TextInput value={f.paxKg} onChangeText={set("paxKg")} keyboardType="numeric" style={input} />
      </Card>
      <Card>
        <Text style={s.text}>Batería: voltaje (V)</Text>
        <TextInput value={f.batteryVoltage} onChangeText={set("batteryVoltage")} keyboardType="numeric" style={input} />
        <Text style={s.text}>Batería: capacidad (Ah)</Text>
        <TextInput value={f.batteryAh} onChangeText={set("batteryAh")} keyboardType="numeric" style={input} />
      </Card>
      <Card>
        <Text style={s.text}>Motor: potencia (W)</Text>
        <TextInput value={f.motorW} onChangeText={set("motorW")} keyboardType="numeric" style={input} />
        <Text style={s.text}>Velocidad máxima (km/h)</Text>
        <TextInput value={f.topSpeedKmh} onChangeText={set("topSpeedKmh")} keyboardType="numeric" style={input} />
      </Card>
      <Card>
        <Text style={s.text}>Marchas</Text>
        <Muted>Nombre y velocidad típica de cada marcha.</Muted>
        {gears.map((g, i) => (
          <View key={i} style={{ flexDirection: "row", gap: space.sm }}>
            <TextInput
              value={g.name}
              onChangeText={(t) => setGear(i, { name: t })}
              style={[input, { flex: 1 }]}
              placeholder="Marcha"
              placeholderTextColor={colors.muted}
            />
            <TextInput
              value={String(g.speedKmh)}
              onChangeText={(t) => setGear(i, { speedKmh: num(t) })}
              keyboardType="numeric"
              style={[input, { flex: 1 }]}
              placeholder="km/h"
              placeholderTextColor={colors.muted}
            />
          </View>
        ))}
      </Card>
    </>
  );
}
```

- [ ] **Step 2: Typecheck + lint**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.

- [ ] **Step 3: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(ui): formulario reutilizable de la ficha del vehículo`.

---

## Task 9: Paso "Vehículo" en el onboarding

**Files:**
- Modify: `src/app/onboarding.tsx`

- [ ] **Step 1: Añadir el paso**

Cambiar `const STEPS = 7;` → `const STEPS = 8;`.

Importar el formulario y tipo:

```ts
import { VehicleForm, type VehicleFormValue } from "@/ui/VehicleForm";
```

Añadir estado (junto a los demás `useState`), usando los defaults por defecto:

```ts
const [vehicle, setVehicle] = useState<VehicleFormValue>({
  vehicleTareKg: 0,
  riderKg: 75,
  paxKg: 75,
  batteryVoltage: 0,
  batteryAh: 0,
  motorW: 0,
  topSpeedKmh: 0,
  gears: [
    { name: "1ª", speedKmh: 15 },
    { name: "2ª", speedKmh: 25 },
    { name: "3ª", speedKmh: 38 },
  ],
});
```

En `renderStep()`, insertar el nuevo paso **antes** del caso de permisos. Como el
`switch` usa `case 0..5` + `default`, cambiar el `default` a `case 6` y añadir
`case 7` para permisos:

```tsx
      case 6:
        return (
          <Card>
            <Text style={h.title}>Tu vehículo</Text>
            <Muted>
              Estos datos afinan la autonomía según el peso y la marcha. Puedes
              omitirlos y completarlos luego en Ajustes.
            </Muted>
          </Card>
        );
      case 7:
        return (/* … el bloque actual de "Permisos" … */);
```

> Nota: el formulario (`<VehicleForm>`) se renderiza como una sección adicional. Para
> respetar el scroll existente, se muestra dentro del `ScrollView` del onboarding,
> fuera del `Animated.View`, solo cuando `step === 6`:

```tsx
{step === 6 ? (
  <VehicleForm value={vehicle} onChange={setVehicle} />
) : null}
```

(colocar este bloque justo después del `Animated.View` que envuelve `renderStep()`).

- [ ] **Step 2: Guardar en `finish()`**

Dentro de `finish`, en la rama `if (!skip)`, tras los `saveSetting` existentes,
añadir:

```ts
        await saveSetting("vehicleTareKg", vehicle.vehicleTareKg);
        await saveSetting("riderKg", vehicle.riderKg);
        await saveSetting("paxKg", vehicle.paxKg);
        await saveSetting("batteryVoltage", vehicle.batteryVoltage);
        await saveSetting("batteryAh", vehicle.batteryAh);
        await saveSetting("motorW", vehicle.motorW);
        await saveSetting("topSpeedKmh", vehicle.topSpeedKmh);
        await saveSetting("gears", vehicle.gears);
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.
Prueba manual (opcional): onboarding muestra 8 segmentos de progreso y el paso
"Tu vehículo" con el formulario.

- [ ] **Step 4: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(onboarding): paso de ficha del vehículo`.

---

## Task 10: Sección "Vehículo" en Ajustes

**Files:**
- Modify: `src/app/(tabs)/settings.tsx`

- [ ] **Step 1: Importar y sincronizar**

```ts
import { VehicleForm, type VehicleFormValue } from "@/ui/VehicleForm";
```

Añadir estado:

```ts
const [vehicle, setVehicle] = useState<VehicleFormValue>({
  vehicleTareKg: 0, riderKg: 75, paxKg: 75,
  batteryVoltage: 0, batteryAh: 0, motorW: 0, topSpeedKmh: 0,
  gears: [
    { name: "1ª", speedKmh: 15 },
    { name: "2ª", speedKmh: 25 },
    { name: "3ª", speedKmh: 38 },
  ],
});
```

En el bloque `if (set && set !== synced) { … }`, añadir:

```ts
    setVehicle({
      vehicleTareKg: set.vehicleTareKg,
      riderKg: set.riderKg,
      paxKg: set.paxKg,
      batteryVoltage: set.batteryVoltage,
      batteryAh: set.batteryAh,
      motorW: set.motorW,
      topSpeedKmh: set.topSpeedKmh,
      gears: set.gears,
    });
```

- [ ] **Step 2: Guardar en `save()`**

Tras `await saveSetting("measureMode", measure);`, añadir:

```ts
    await saveSetting("vehicleTareKg", vehicle.vehicleTareKg);
    await saveSetting("riderKg", vehicle.riderKg);
    await saveSetting("paxKg", vehicle.paxKg);
    await saveSetting("batteryVoltage", vehicle.batteryVoltage);
    await saveSetting("batteryAh", vehicle.batteryAh);
    await saveSetting("motorW", vehicle.motorW);
    await saveSetting("topSpeedKmh", vehicle.topSpeedKmh);
    await saveSetting("gears", vehicle.gears);
```

- [ ] **Step 3: Renderizar la sección**

Insertar antes de `<Text style={s.sectionTitle}>Datos y respaldo</Text>`:

```tsx
        <Text style={s.sectionTitle}>Vehículo</Text>
        <VehicleForm value={vehicle} onChange={setVehicle} />
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.
Prueba manual (opcional): editar tara/vel. máxima, pulsar "Guardar", reabrir
Ajustes y ver los valores persistidos.

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(settings): sección de ficha del vehículo`.

---

## Task 11: Condiciones en la Prueba de autonomía

**Files:**
- Modify: `src/app/range-test.tsx`

- [ ] **Step 1: Imports y selección de condiciones**

Añadir imports:

```ts
import { resolveParams, type Conditions } from "@/domain/consumption";
```

Añadir estado (inicializado desde `set`), y un efecto de siembra:

```ts
const [gearIdx, setGearIdx] = useState(0);
const [weightIdx, setWeightIdx] = useState(0);
const [seeded, setSeeded] = useState(false);
if (set && !seeded) {
  setSeeded(true);
  setGearIdx(set.selectedGear);
  setWeightIdx(set.selectedWeight);
}
```

Calcular las condiciones de la prueba:

```ts
const gear = set?.gears[gearIdx] ?? set?.gears[0];
const weight =
  set?.weightPresets[weightIdx] ?? set?.weightPresets[0];
const cond: Conditions | null =
  gear && weight
    ? { speedKmh: gear.speedKmh, weightKg: weight.kg }
    : null;
```

- [ ] **Step 2: UI de selección (chips)**

Dentro del bloque `{c ? ( <> … </> ) : …}`, antes del `preview`, añadir:

```tsx
          <Muted>Condiciones de la prueba</Muted>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(set?.gears ?? []).map((g, i) => (
              <Chip key={g.name} label={g.name} active={gearIdx === i} onPress={() => setGearIdx(i)} />
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(set?.weightPresets ?? []).map((w, i) => (
              <Chip key={w.label} label={w.label} active={weightIdx === i} onPress={() => setWeightIdx(i)} />
            ))}
          </View>
```

- [ ] **Step 3: Guardar condiciones y anclar el modelo en `apply()`**

Dentro de `run`, tras `saveSetting("rangeKm", …)`, añadir:

```ts
      if (cond) {
        const params = resolveParams(set.topSpeedKmh, cond);
        await saveSetting("rangeModel", {
          ...params,
          corrections: set.rangeModel.corrections,
        });
      }
```

Y en `logCalibration`, añadir los campos nuevos:

```ts
        await logCalibration({
          at: Date.now(),
          chargeId: c.id,
          kmCycle: c.kmTotal,
          fractionUsed,
          rangeResult: next,
          weightKg: cond ? cond.weightKg : null,
          gear: gear ? gear.name : null,
        });
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` → 0 errores (aquí se resuelve el pendiente de Task 5).
Run: `npm run lint` → limpio.
Run: `npm test` → verde.

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(range-test): condiciones de marcha y peso de la prueba`.

---

## Task 12: Bandas GPS en el motor de tracking

**Files:**
- Modify: `src/platform/tracking/engine.ts`

- [ ] **Step 1: Importar helpers**

```ts
import { addBand, parseBands } from "@/domain/speedBands";
```

- [ ] **Step 2: Acumular bandas por lote**

Antes del `for (const l of raw)`, añadir:

```ts
  let bands = parseBands(active?.speedBands ?? null);
```

Dentro del bucle, reemplazar `add += segmentKm(prev, cur);` por:

```ts
    const seg = segmentKm(prev, cur);
    add += seg;
```

y dentro del `if (kmh != null) { … }` añadir al final:

```ts
      bands = addBand(bands, kmh, seg);
```

- [ ] **Step 3: Persistir las bandas al actualizar el viaje**

En el `db.update(trips).set({ … })` (bloque `if (add > 0)`), añadir:

```ts
        .set({
          distanceKm: active.distanceKm + add,
          maxSpeedKmh: vmax,
          speedBands: JSON.stringify(bands),
        })
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.
Run: `npm test` → verde (los tests de dominio no tocan el motor).

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(tracking): acumular bandas de velocidad en viajes GPS`.

---

## Task 13: Cierre de viaje con peso y marcha

**Files:**
- Modify: `src/app/trip.tsx`

- [ ] **Step 1: Estado del cierre**

Añadir estado (junto a `manualKm`):

```ts
const [weightIdx, setWeightIdx] = useState<number | null>(null);
const [weightKg, setWeightKg] = useState("");
const [gearIdx, setGearIdx] = useState<number | null>(null);
```

Sembrar desde los ajustes al abrir el modal: en `stop()`, antes de abrir:

```ts
    setWeightIdx(set?.selectedWeight ?? 0);
    setWeightKg(String(set?.weightPresets[set.selectedWeight]?.kg ?? ""));
    setGearIdx(set?.selectedGear ?? 0);
```

- [ ] **Step 2: Resolver condiciones y cerrar**

Añadir helper:

```ts
const resolvedWeight = () => {
  const v = Number(weightKg.replace(",", "."));
  return isFinite(v) && v > 0 ? v : null;
};
const resolvedGear = () =>
  gearIdx != null ? (set?.gears[gearIdx]?.name ?? null) : null;
```

Modificar `confirmManual` y unificar con el cierre GPS. Reemplazar ambos
`doStop`/`confirmManual` por:

```ts
  const finishTrip = async () => {
    if (set?.measureMode === "manual") {
      const v = Number(manualKm.replace(",", "."));
      if (!isFinite(v) || v < 0)
        return Alert.alert("Km inválidos", "Escribe un número válido (0 o más).");
      if (trip) await editTripDistance(trip.id, v);
    }
    try {
      await endTrip({ weightKg: resolvedWeight(), gear: resolvedGear() });
    } catch (e) {
      Alert.alert(
        "No se pudo terminar el viaje",
        e instanceof Error ? e.message : String(e),
      );
      return;
    }
    try {
      await stopTracking();
      if (set?.autoTrip) await startWatch();
      await scheduleIdleReminder(set?.idleDays ?? 14);
    } catch {
      /* el viaje ya quedó cerrado */
    }
    setCloseOpen(false);
    refresh();
    router.replace("/");
  };
```

`stop()` abre siempre el modal de cierre:

```ts
  const stop = () => {
    setManualKm("");
    setWeightIdx(set?.selectedWeight ?? 0);
    setWeightKg(String(set?.weightPresets[set.selectedWeight]?.kg ?? ""));
    setGearIdx(set?.selectedGear ?? 0);
    setCloseOpen(true);
  };
```

- [ ] **Step 3: Modal de cierre**

Reemplazar el `Modal` actual (visible `manualOpen`) por uno `visible={closeOpen}`
que contiene: (a) si manual, el `TextInput` de km; (b) chips de peso + input de kg;
(c) chips de marcha; y el botón "Guardar y terminar" → `finishTrip`.

```tsx
      <Modal visible={closeOpen} transparent animationType="fade" onRequestClose={() => setCloseOpen(false)}>
        <View style={h.backdrop}>
          <View style={h.modalCard}>
            <Text style={s.text}>Cerrar viaje</Text>
            {manual ? (
              <>
                <Muted>Km recorridos</Muted>
                <TextInput value={manualKm} onChangeText={setManualKm} keyboardType="numeric" autoFocus placeholder="0" placeholderTextColor={colors.muted} style={h.modalInput} />
              </>
            ) : null}
            <Muted>Peso</Muted>
            <View style={h.chips}>
              {(set?.weightPresets ?? []).map((w, i) => (
                <Chip key={w.label} label={w.label} active={weightIdx === i} onPress={() => { setWeightIdx(i); setWeightKg(String(w.kg)); }} />
              ))}
            </View>
            <TextInput value={weightKg} onChangeText={setWeightKg} keyboardType="numeric" placeholder="kg" placeholderTextColor={colors.muted} style={h.modalInput} />
            <Muted>Marcha</Muted>
            <View style={h.chips}>
              {(set?.gears ?? []).map((g, i) => (
                <Chip key={g.name} label={g.name} active={gearIdx === i} onPress={() => setGearIdx(i)} />
              ))}
            </View>
            <Btn label="Guardar y terminar" kind="danger" onPress={finishTrip} />
            <Btn label="Cancelar" kind="ghost" onPress={() => setCloseOpen(false)} />
          </View>
        </View>
      </Modal>
```

Añadir a `const h = StyleSheet.create({ … })`:

```ts
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
```

Añadir `const [closeOpen, setCloseOpen] = useState(false);` y quitar
`manualOpen`/`setManualOpen`.

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.
Prueba manual (opcional): cerrar un viaje pidiendo peso/marcha y verlo en Historial.

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(trip): pedir peso y marcha al cerrar el viaje`.

---

## Task 14: Editar peso y marcha de un viaje

**Files:**
- Modify: `src/app/trip-edit.tsx`

- [ ] **Step 1: Estado y siembra**

Añadir imports:

```ts
import { Chip } from "@/ui/components";
import { useSettings } from "@/state/queries";
import { setTripConditions } from "@/data/repositories/chargeRepo";
```

Añadir estado y sembrar en el `useEffect` existente:

```ts
import { useSettings } from "@/state/queries";
const { data: set } = useSettings();
const [weightKg, setWeightKg] = useState("");
const [gear, setGear] = useState<string | null>(null);
useEffect(() => {
  getTrip(tid).then((t) => {
    if (!t) return;
    setKm(t.distanceKm.toFixed(2));
    setWeightKg(t.weightKg != null ? String(t.weightKg) : "");
    setGear(t.gear ?? null);
  });
}, [tid]);
```

- [ ] **Step 2: Guardar condiciones**

En `save()`, tras `editTripDistance(tid, v)`:

```ts
    const w = Number(weightKg.replace(",", "."));
    await setTripConditions(tid, {
      weightKg: isFinite(w) && w > 0 ? w : null,
      gear,
    });
```

- [ ] **Step 3: UI**

Dentro de la `Card` de distancia (o en una nueva), añadir chips de marcha e input
de peso:

```tsx
        <Card>
          <Text style={s.text}>Peso (kg)</Text>
          <TextInput value={weightKg} onChangeText={setWeightKg} keyboardType="numeric" style={{ color: colors.text, fontSize: 18, borderBottomWidth: 1, borderColor: colors.glassBorder }} />
          <Text style={s.text}>Marcha</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(set?.gears ?? []).map((g) => (
              <Chip key={g.name} label={g.name} active={gear === g.name} onPress={() => setGear(g.name)} />
            ))}
          </View>
        </Card>
```

(Importar `View` desde `react-native`.)

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(trip-edit): editar peso y marcha del viaje`.

---

# Etapa 4 — Inicio

## Task 15: Chips de marcha y peso bajo el anillo

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

- [ ] **Step 1: Importar `Chip` y `saveSetting`**

Ajustar imports:

```ts
import { Btn, Card, Chip, Muted, StatTile, s } from "@/ui/components";
```

(`saveSetting` ya está importado.)

- [ ] **Step 2: Renderizar los chips**

Dentro de la `Card blur` del héroe, después del bloque `<Muted>Útil …</Muted>` y
antes de "Es una estimación…", añadir:

```tsx
        <Muted>Marcha</Muted>
        <View style={h.chips}>
          {(set?.gears ?? []).map((g, i) => (
            <Chip
              key={g.name}
              label={g.name}
              active={set?.selectedGear === i}
              onPress={async () => {
                await saveSetting("selectedGear", i);
                refresh();
              }}
            />
          ))}
        </View>
        <Muted>Peso</Muted>
        <View style={h.chips}>
          {(set?.weightPresets ?? []).map((w, i) => (
            <Chip
              key={w.label}
              label={w.label}
              active={set?.selectedWeight === i}
              onPress={async () => {
                await saveSetting("selectedWeight", i);
                refresh();
              }}
            />
          ))}
        </View>
```

- [ ] **Step 3: Mostrar el total por condiciones**

Cambiar el texto "Útil … de {set.rangeKm} km" para usar el total del modelo:

```tsx
            <Muted>
              Útil {r ? r.usable.toFixed(1) : "--"} km de{" "}
              {r ? r.total.toFixed(0) : set.rangeKm} km · reserva{" "}
              {Math.round(set.reserve * 100)} %
            </Muted>
```

Añadir a `const h = StyleSheet.create({ … })`:

```ts
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` → 0 errores. `npm run lint` → limpio.
Prueba manual (opcional): cambiar de marcha/peso y ver que el anillo y el texto
cambian; reabrir la app y ver que la selección persiste.

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `feat(home): selección de marcha y peso en el héroe`.

---

# Etapa 5 — Verificación final

## Task 16: Gate de calidad

- [ ] **Step 1: Suite completa**

Run: `npm test`
Expected: PASS (todos los suites, incluidos los nuevos de `consumption` y `speedBands`).

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: 0 errores.

- [ ] **Step 3: Lint**

Run: `npm run lint`
Expected: 0 errores / 0 avisos.

- [ ] **Step 4: Prueba manual (checklist del spec)**

- [ ] Sin datos de vehículo, la autonomía equivale al `rangeKm` actual.
- [ ] Migración aplicada sin pérdida: viajes previos siguen visibles en Historial.
- [ ] Editar la ficha del vehículo en onboarding, Prueba de autonomía y Ajustes
      afecta la misma fuente (`settings`).
- [ ] Cerrar viaje guarda peso y marcha (modo GPS y manual).
- [ ] Inicio: los chips de marcha/peso cambian el anillo y el texto.
- [ ] Exportar CSV incluye `peso_kg,marcha,bandas`; respaldo JSON los incluye.
- [ ] Importar un respaldo restaura los campos nuevos.

- [ ] **Step 5: Checkpoint (commit tras OK del usuario)**

Mensaje propuesto: `chore(release): autonomía por marcha y peso`.

---

## Autorevisión del plan (hecha)

- **Cobertura del spec:** objetivo (Tasks 1, 6, 15), modelo híbrido (1), dual GPS/manual
  (2, 12, 13), presets+kg (3, 13), datos del vehículo (3, 8–10), chips en Inicio (15),
  formulario único (8–10), estilo existente (8, 13, 15), modelo de datos (3–5),
  captura (8–14), bandas GPS (12), export/respaldo (7), casos límite (1, 6, 13),
  criterios de aceptación (16).
- **Sin placeholders:** todas las tareas traen código o valores concretos.
- **Consistencia de tipos:** `Conditions`, `ModelState`, `Gear`, `WeightPreset`,
  `endTrip(patch)`, `setTripConditions`, `logCalibration(…, weightKg, gear)`,
  `useRange().total` se usan con la misma firma en todas las tareas.
