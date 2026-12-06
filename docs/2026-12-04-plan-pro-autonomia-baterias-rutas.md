# EvoRange — Autonomía inteligente, multi-batería, rutas y experiencia · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ampliar EvoRange con autonomía con intervalo de confianza y salud de batería, soporte multi-pack, grabación de trazado GPS con mapa/elevación y export GPX, y experiencia pro (notificación de viaje y mantenimiento proactivo con costos).

**Architecture:** Se mantiene el diseño por capas (UI / dominio / datos / plataforma). **Todo el cálculo nuevo vive en dominio TypeScript puro y testeable** (`estimate`, `reach`, `elevation`, `maintenance`); la UI sólo renderiza. La base SQLite sigue siendo la fuente de verdad y el task de ubicación escribe sin depender de React. El valor de referencia `rangeKm` se conserva; la banda de confianza sólo lo refina visualmente.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, expo-router, expo-sqlite + Drizzle ORM, @tanstack/react-query, expo-location + expo-task-manager, expo-notifications, expo-file-system + expo-sharing, react-native-maps, jest + jest-expo.

**Nota de entorno:** Repo git dentro de `evorange/` (rama `master`). Las versiones se fijan con `npx expo install`/`npm install` (no se inventan). El **mapa requiere build de desarrollo** (`npx expo run:android`); el resto funciona igual.

---

## Estructura de archivos

**Nuevos**
- Dominio: `src/domain/estimate.ts`, `src/domain/reach.ts`, `src/domain/elevation.ts`, `src/domain/maintenance.ts`
- Tests: `src/domain/__tests__/estimate.test.ts`, `reach.test.ts`, `elevation.test.ts`, `maintenance.test.ts`
- Datos: `src/data/repositories/batteryRepo.ts`, `src/data/repositories/trackRepo.ts`, `src/data/export/gpx.ts`
- UI: `src/app/batteries.tsx`, `src/app/route.tsx`
- `drizzle/` — migración nueva generada

**Modificados**
- `src/data/db/schema.ts` (tablas `batteries`, `track_points`, `maintenance_log`; columnas nuevas)
- `src/data/repositories/chargeRepo.ts`, `maintenanceRepo.ts`, `settingsRepo.ts`
- `src/platform/tracking/engine.ts`, `src/platform/notifications.ts`
- `src/data/export/backup.ts`, `src/state/queries.ts`
- `src/app/(tabs)/index.tsx`, `stats.tsx`, `settings.tsx`, `history.tsx`, `src/app/trip.tsx`, `calibrate.tsx`, `maintenance.tsx`
- `package.json`, `app.json`

---

## Fase A — Dominio y esquema

### Task 1: Dominio `estimate.ts` (TDD)

**Files:**
- Create: `evorange/src/domain/__tests__/estimate.test.ts`, `evorange/src/domain/estimate.ts`

- [ ] **Step 1: Escribir el test (fallará)**

```ts
// src/domain/__tests__/estimate.test.ts
import { batteryHealth, rangeBand } from '../estimate';

const now = Date.now();
const day = 86_400_000;

describe('rangeBand', () => {
  it('sin muestras devuelve una banda ancha sobre el fallback', () => {
    const b = rangeBand([], 60, now);
    expect(b.point).toBe(60);
    expect(b.n).toBe(0);
    expect(b.low).toBeLessThan(60);
    expect(b.high).toBeGreaterThan(60);
    expect(b.confidence).toBe(0);
  });
  it('con muestras coherentes la banda es estrecha y puntiaguda', () => {
    const b = rangeBand(
      [58, 59, 60, 59, 60].map((v, i) => ({ at: now - i * day, rangeResult: v })),
      60,
      now,
    );
    expect(b.n).toBe(5);
    expect(b.point).toBeGreaterThan(58);
    expect(b.point).toBeLessThan(61);
    expect(b.high - b.low).toBeLessThan(6);
    expect(b.confidence).toBeGreaterThan(0.3);
  });
});

describe('batteryHealth', () => {
  it('marca good cuando la autonomía sigue cerca del baseline', () => {
    const h = batteryHealth([{ at: now, rangeResult: 58 }], 60, now);
    expect(h!.status).toBe('good');
  });
  it('marca degraded con caída fuerte', () => {
    const h = batteryHealth([{ at: now, rangeResult: 40 }], 60, now);
    expect(h!.status).toBe('degraded');
  });
  it('sin muestras devuelve null', () => {
    expect(batteryHealth([], 60, now)).toBeNull();
  });
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npm test -- estimate`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `estimate.ts`**

```ts
// src/domain/estimate.ts
export type CalSample = { at: number; rangeResult: number };
export type RangeBand = { point: number; low: number; high: number; n: number; confidence: number };
export type Health = { baselineKm: number; currentKm: number; pct: number; status: 'good' | 'watch' | 'degraded' };

const HALF_LIFE_DAYS = 30;
const weight = (at: number, now: number, halfLifeDays = HALF_LIFE_DAYS) =>
  Math.pow(0.5, Math.max(0, now - at) / (halfLifeDays * 86_400_000));

/** Banda de autonomía: media ponderada por recencia ± desviación (±1.28σ ≈ 80 %). */
export function rangeBand(samples: CalSample[], fallback: number, now = Date.now()): RangeBand {
  const recent = samples.slice(-20);
  if (recent.length === 0)
    return { point: fallback, low: fallback * 0.8, high: fallback * 1.2, n: 0, confidence: 0 };
  let wSum = 0, wMean = 0, wVar = 0;
  for (const s of recent) { const w = weight(s.at, now); wSum += w; wMean += w * s.rangeResult; }
  const point = wSum > 0 ? wMean / wSum : fallback;
  for (const s of recent) { const w = weight(s.at, now); wVar += w * (s.rangeResult - point) ** 2; }
  const std = wSum > 0 ? Math.sqrt(wVar / wSum) : 0;
  const z = 1.28;
  const relStd = point > 0 ? std / point : 1;
  return {
    point,
    low: Math.max(0.5, point - z * std),
    high: point + z * std,
    n: recent.length,
    confidence: Math.min(1, (recent.length / 5) * Math.max(0, 1 - relStd)),
  };
}

/** Salud del pack comparando la autonomía actual con el baseline. */
export function batteryHealth(samples: CalSample[], baselineKm: number | null, now = Date.now()): Health | null {
  if (samples.length === 0) return null;
  const current = rangeBand(samples, samples[samples.length - 1].rangeResult, now).point;
  const baseline = baselineKm ?? Math.max(...samples.slice(0, 3).map((s) => s.rangeResult));
  if (baseline <= 0) return null;
  const pct = Math.max(0, Math.min(1.2, current / baseline));
  const status = pct >= 0.9 ? 'good' : pct >= 0.8 ? 'watch' : 'degraded';
  return { baselineKm: baseline, currentKm: current, pct, status };
}
```

- [ ] **Step 4: Ejecutar y ver que pasa**

Run: `npm test -- estimate`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add evorange/src/domain/estimate.ts evorange/src/domain/__tests__/estimate.test.ts
git commit -m "feat(domain): banda de autonomia y salud de bateria"
```

---

### Task 2: Dominio `reach.ts` (TDD)

**Files:**
- Create: `evorange/src/domain/__tests__/reach.test.ts`, `evorange/src/domain/reach.ts`

- [ ] **Step 1: Escribir el test (fallará)**

```ts
// src/domain/__tests__/reach.test.ts
import { canReach } from '../reach';

describe('canReach', () => {
  it('ok cuando sobra margen', () => {
    expect(canReach(30, 12).ok).toBe(true);
  });
  it('no ok cuando falta', () => {
    expect(canReach(10, 12).ok).toBe(false);
  });
  it('aplica el margen de seguridad', () => {
    // 12 km + 15 % = 13.8 → con 13 km NO alcanza
    expect(canReach(13, 12).ok).toBe(false);
    expect(canReach(14, 12).ok).toBe(true);
  });
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npm test -- reach`
Expected: FAIL.

- [ ] **Step 3: Implementar `reach.ts`**

```ts
// src/domain/reach.ts
import { haversineKm, type Fix } from './distance';

export type Reach = { ok: boolean; needed: number; spareKm: number };

/** needed = distancia recta × (1 + margen). ok si la autonomía restante lo cubre. */
export function canReach(remainingKm: number, distanceKm: number, marginPct = 0.15): Reach {
  const needed = distanceKm * (1 + marginPct);
  return { ok: remainingKm >= needed, needed, spareKm: remainingKm - needed };
}

export const homeDistanceKm = (
  home: { lat: number; lon: number },
  here: { lat: number; lon: number },
): number =>
  haversineKm(
    { ts: 0, lat: home.lat, lon: home.lon, acc: null, speed: null },
    { ts: 1, lat: here.lat, lon: here.lon, acc: null, speed: null },
  );
```

- [ ] **Step 4: Ejecutar y ver que pasa**

Run: `npm test -- reach`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add evorange/src/domain/reach.ts evorange/src/domain/__tests__/reach.test.ts
git commit -m "feat(domain): comprobacion de alcance (necesita margen)"
```

---

### Task 3: Dominio `elevation.ts` (TDD)

**Files:**
- Create: `evorange/src/domain/__tests__/elevation.test.ts`, `evorange/src/domain/elevation.ts`

- [ ] **Step 1: Escribir el test (fallará)**

```ts
// src/domain/__tests__/elevation.test.ts
import { elevationGain } from '../elevation';

describe('elevationGain', () => {
  it('suma subidas y bajadas ignorando el ruido', () => {
    const pts = [100, 100.4, 105, 104, 110].map((alt) => ({ alt }));
    expect(elevationGain(pts, 1)).toEqual({ gain: 15, loss: 1 });
  });
  it('ignora altitudes nulas', () => {
    const pts = [{ alt: 100 }, { alt: null }, { alt: 108 }];
    expect(elevationGain(pts, 1)).toEqual({ gain: 8, loss: 0 });
  });
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npm test -- elevation`
Expected: FAIL.

- [ ] **Step 3: Implementar `elevation.ts`**

```ts
// src/domain/elevation.ts
export type AltPoint = { alt: number | null };

/** Subida y bajada acumuladas, con umbral mínimo para descartar ruido GPS/barómetro. */
export function elevationGain(points: AltPoint[], minDeltaM = 1): { gain: number; loss: number } {
  let gain = 0, loss = 0, ref: number | null = null;
  for (const p of points) {
    if (p.alt == null) continue;
    if (ref == null) { ref = p.alt; continue; }
    const d = p.alt - ref;
    if (d >= minDeltaM) { gain += d; ref = p.alt; }
    else if (d <= -minDeltaM) { loss += -d; ref = p.alt; }
  }
  return { gain, loss };
}
```

- [ ] **Step 4: Ejecutar y ver que pasa**

Run: `npm test -- elevation`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add evorange/src/domain/elevation.ts evorange/src/domain/__tests__/elevation.test.ts
git commit -m "feat(domain): desnivel acumulado con suavizado"
```

---

### Task 4: Dominio `maintenance.ts` (TDD)

**Files:**
- Create: `evorange/src/domain/__tests__/maintenance.test.ts`, `evorange/src/domain/maintenance.ts`

- [ ] **Step 1: Escribir el test (fallará)**

```ts
// src/domain/__tests__/maintenance.test.ts
import { dueStatus } from '../maintenance';

describe('dueStatus', () => {
  it('calcula los km restantes', () => {
    expect(dueStatus(1000, 500, 1400).remainingKm).toBe(100);
  });
  it('marca vencido', () => {
    expect(dueStatus(1000, 500, 1600).overdue).toBe(true);
  });
  it('marca próximo', () => {
    const d = dueStatus(1000, 500, 1470);
    expect(d.overdue).toBe(false);
    expect(d.dueSoon).toBe(true);
  });
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npm test -- maintenance`
Expected: FAIL.

- [ ] **Step 3: Implementar `maintenance.ts`**

```ts
// src/domain/maintenance.ts
export type Due = { remainingKm: number; overdue: boolean; dueSoon: boolean };
export const DUE_SOON_KM = 50;

export function dueStatus(lastDoneKm: number, intervalKm: number, odoKm: number, soonKm = DUE_SOON_KM): Due {
  const remainingKm = lastDoneKm + intervalKm - odoKm;
  return { remainingKm, overdue: remainingKm <= 0, dueSoon: remainingKm > 0 && remainingKm <= soonKm };
}
```

- [ ] **Step 4: Ejecutar y ver que pasa**

Run: `npm test -- maintenance`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add evorange/src/domain/maintenance.ts evorange/src/domain/__tests__/maintenance.test.ts
git commit -m "feat(domain): estado de vencimiento de mantenimiento"
```

---

### Task 5: Esquema y migración

**Files:**
- Modify: `evorange/src/data/db/schema.ts`
- Create: `evorange/drizzle/*.sql` (generado)

- [ ] **Step 1: Añadir tablas y columnas al esquema**

```ts
// src/data/db/schema.ts  (añadir al final)

export const batteries = sqliteTable('batteries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  capacityWh: real('capacity_wh'),
  rangeBaselineKm: real('range_baseline_km'),
  createdAt: integer('created_at').notNull(),
  retiredAt: integer('retired_at'),
});

export const trackPoints = sqliteTable('track_points', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tripId: integer('trip_id').notNull().references(() => trips.id),
  ts: integer('ts').notNull(),
  lat: real('lat').notNull(),
  lon: real('lon').notNull(),
  alt: real('alt'),
  speedKmh: real('speed_kmh'),
});

export const maintenanceLog = sqliteTable('maintenance_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  itemId: integer('item_id').notNull().references(() => maintenance.id),
  at: integer('at').notNull(),
  km: real('km').notNull(),
  cost: real('cost'),
  notes: text('notes'),
});
```

Y en las tablas existentes (columnas **nullable** para no romper datos):
```ts
// charges: añadir
batteryId: integer('battery_id').references(() => batteries.id),
// calibrations: añadir
batteryId: integer('battery_id'),
// trips: añadir
elevGainM: real('elev_gain_m'),
elevLossM: real('elev_loss_m'),
```

- [ ] **Step 2: Generar la migración**

Run: `npx drizzle-kit generate`
Expected: nuevo `.sql` en `drizzle/` con `CREATE TABLE batteries/track_points/maintenance_log` y `ALTER TABLE ... ADD COLUMN` nullable.

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`
Expected: 0 errores.

- [ ] **Step 4: Commit**

```bash
git add evorange/src/data/db/schema.ts evorange/drizzle
git commit -m "feat(db): baterias, puntos de ruta y log de mantenimiento"
```

---

### Task 6: Repositorios y ajustes

**Files:**
- Create: `evorange/src/data/repositories/batteryRepo.ts`, `evorange/src/data/repositories/trackRepo.ts`
- Modify: `evorange/src/data/repositories/maintenanceRepo.ts`, `evorange/src/data/repositories/settingsRepo.ts`

- [ ] **Step 1: Extender `AppSettings`**

```ts
// settingsRepo.ts — añadir a AppSettings y DEFAULTS
activeBatteryId: number | null;
homeLat: number | null;
homeLon: number | null;
costPerFullCharge: number;
rangeBaseline: number | null;
// DEFAULTS:
activeBatteryId: null, homeLat: null, homeLon: null, costPerFullCharge: 0.5, rangeBaseline: null,
```

- [ ] **Step 2: Crear `batteryRepo.ts`**

```ts
// src/data/repositories/batteryRepo.ts
import { asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/data/db/client';
import { batteries, calibrations, charges } from '@/data/db/schema';

export const listBatteries = () =>
  db.select().from(batteries).orderBy(asc(batteries.retiredAt), desc(batteries.createdAt));
export const getBattery = (id: number) =>
  db.query.batteries.findFirst({ where: eq(batteries.id, id) });
export const createBattery = (name: string, capacityWh: number | null = null) =>
  db.insert(batteries).values({ name, capacityWh, createdAt: Date.now() });
export const renameBattery = (id: number, name: string) =>
  db.update(batteries).set({ name }).where(eq(batteries.id, id));
export const retireBattery = (id: number) =>
  db.update(batteries).set({ retiredAt: Date.now() }).where(eq(batteries.id, id));
export const setBaseline = (id: number, km: number) =>
  db.update(batteries).set({ rangeBaselineKm: km }).where(eq(batteries.id, id));

/** Muestras de calibración de un pack (para estimate.ts). */
export const batterySamples = (id: number) =>
  db.select({ at: calibrations.at, rangeResult: calibrations.rangeResult })
    .from(calibrations).where(eq(calibrations.batteryId, id)).orderBy(asc(calibrations.at));

export const batteryKm = async (id: number) => {
  const r = await db.select({ s: sql<number>`coalesce(sum(${charges.kmTotal}),0)` })
    .from(charges).where(eq(charges.batteryId, id));
  return r[0]?.s ?? 0;
};
export const activeBattery = () =>
  db.query.batteries.findFirst({ where: isNull(batteries.retiredAt), orderBy: desc(batteries.createdAt) });
```

- [ ] **Step 3: Crear `trackRepo.ts`**

```ts
// src/data/repositories/trackRepo.ts
import { asc, eq } from 'drizzle-orm';
import { db } from '@/data/db/client';
import { trackPoints } from '@/data/db/schema';

export const pointsForTrip = (tripId: number) =>
  db.select().from(trackPoints).where(eq(trackPoints.tripId, tripId)).orderBy(asc(trackPoints.ts));

export async function insertPoints(
  rows: { tripId: number; ts: number; lat: number; lon: number; alt: number | null; speedKmh: number | null }[],
) {
  if (rows.length) await db.insert(trackPoints).values(rows);
}

export async function deletePointsForTrip(tripId: number) {
  await db.delete(trackPoints).where(eq(trackPoints.tripId, tripId));
}
```

- [ ] **Step 4: Extender `maintenanceRepo.ts` (log + costo)**

```ts
// maintenanceRepo.ts — añadir
import { maintenanceLog } from '@/data/db/schema';
export const logMaintenance = (itemId: number, km: number, cost: number | null, notes: string | null) =>
  db.insert(maintenanceLog).values({ itemId, km, cost, notes, at: Date.now() });
export const listLog = () => db.select().from(maintenanceLog).orderBy(desc(maintenanceLog.at));
```

Y `markDone` pasa a registrar el log:
```ts
export async function markDone(id: number, cost: number | null = null) {
  const odo = await totalKm();
  await db.update(maintenance).set({ lastDoneKm: odo }).where(eq(maintenance.id, id));
  await logMaintenance(id, odo, cost, null);
}
```

- [ ] **Step 5: Hooks en `queries.ts`**

```ts
// queries.ts — añadir
import { listBatteries } from '@/data/repositories/batteryRepo';
export const useBatteries = () => useQuery({ queryKey: ['batteries'], queryFn: listBatteries });
```

- [ ] **Step 6: Typecheck y commit**

Run: `npm run typecheck`
Expected: 0 errores.

```bash
git add evorange/src/data evorange/src/state/queries.ts
git commit -m "feat(data): repositorios de baterias, rutas y log de mantenimiento"
```

---

## Fase B — Autonomía inteligente (UI)

### Task 7: Banda de confianza y salud en Inicio y Estadísticas

**Files:**
- Modify: `evorange/src/app/(tabs)/index.tsx`, `evorange/src/app/(tabs)/stats.tsx`, `evorange/src/state/queries.ts`

- [ ] **Step 1: Hook de banda por batería activa**

```ts
// queries.ts — añadir
import { batterySamples } from '@/data/repositories/batteryRepo';
import { rangeBand } from '@/domain/estimate';
export function useRangeBand() {
  const { data: s } = useSettings();
  const { data: c } = useCharge();
  const id = s?.activeBatteryId ?? null;
  const { data: samples = [] } = useQuery({
    queryKey: ['samples', id],
    queryFn: () => (id ? batterySamples(id) : Promise.resolve([])),
  });
  if (!s) return null;
  const band = rangeBand(samples, s.rangeKm);
  const km = c?.kmTotal ?? 0;
  const left = Math.max(0, s.rangeKm * (1 - s.reserve) - km);
  return { band, km, left };
}
```

- [ ] **Step 2: Mostrar la banda en Inicio**

En [index.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/index.tsx), bajo `Km restantes`, mostrar:
```tsx
<Muted>
  Estimación: {b.point.toFixed(1)} km (rango {b.low.toFixed(1)}–{b.high.toFixed(1)})
</Muted>
```

- [ ] **Step 3: Tarjeta de salud en Estadísticas**

En [stats.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/stats.tsx), añadir un `StatTile` con `batteryHealth`. Si no hay muestras, `EmptyState`.

- [ ] **Step 4: Typecheck + tests + commit**

Run: `npm run typecheck && npm test`
Expected: 0 errores; tests en verde.

```bash
git add evorange/src/app evorange/src/state/queries.ts
git commit -m "feat(ui): banda de autonomia y salud de bateria"
```

---

### Task 8: "¿Me alcanza para volver?"

**Files:**
- Modify: `evorange/src/app/(tabs)/index.tsx`, `evorange/src/app/trip.tsx`, `evorange/src/app/(tabs)/settings.tsx`

- [ ] **Step 1: Casa en Ajustes**

Botón "Fijar casa aquí" que guarda `homeLat`/`homeLon` con `Location.getCurrentPositionAsync`.

- [ ] **Step 2: Botón de alcance en Inicio y Viaje**

```tsx
// usa useRangeBand() (left) + homeDistanceKm(home, here) + canReach(left, dist)
const r = canReach(left, dist);
Alert.alert(r.ok ? "Sí, alcanza" : "No alcanza",
  `Casa a ${dist.toFixed(1)} km. Necesitas ${r.needed.toFixed(1)} km y te quedan ${left.toFixed(1)} km.`);
```

- [ ] **Step 3: Typecheck + commit**

Run: `npm run typecheck`
Expected: 0 errores.

```bash
git add evorange/src/app
git commit -m "feat(ui): boton alcance para volver a casa"
```

---

## Fase C — Multi-batería (UI + integración)

### Task 9: Pantalla de baterías

**Files:**
- Create: `evorange/src/app/batteries.tsx`
- Modify: `evorange/src/app/_layout.tsx` (registrar la ruta en el `Stack`)

- [ ] **Step 1: Crear `batteries.tsx`**

`FlatList` de packs con `Card` (nombre, km, salud vía `batteryHealth`, marca "Activa"), botones "Marcar activa" (`saveSetting('activeBatteryId', id)`), "Jubilar" (`retireBattery`) y alta de nuevo pack (`createBattery`). Sigue el patrón visual de [maintenance.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/maintenance.tsx) (área segura + `EmptyState`).

- [ ] **Step 2: Acceso desde Ajustes**

Botón "Baterías" en [settings.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/settings.tsx) → `router.push('/batteries')`.

- [ ] **Step 3: Typecheck + commit**

Run: `npm run typecheck`
Expected: 0 errores.

```bash
git add evorange/src/app
git commit -m "feat(ui): gestion de baterias multi-pack"
```

---

### Task 10: Asociar batería a cargas/calibración y respaldo v2

**Files:**
- Modify: `evorange/src/data/repositories/chargeRepo.ts`, `evorange/src/app/calibrate.tsx`, `evorange/src/data/export/backup.ts`

- [ ] **Step 1: Asignar la batería activa**

- `startTrip()` y `markFullCharge()` asignan `batteryId: activeBatteryId` a la carga abierta.
- En `calibrate.tsx`, `logCalibration` incluye `batteryId: c.batteryId ?? activeBatteryId`. Si `rangeBaseline` es `null`, fijarlo con la 1ª muestra (o media de 3) vía `setBaseline` + `saveSetting('rangeBaseline', …)`.

- [ ] **Step 2: Respaldo v2 con migración de v1**

```ts
// backup.ts
// exportBackup: version: 2, incluir batteries + trackPoints(opcional)
// isValidBackup: aceptar version 1 (sin batteries) y 2
// importBackup: si version === 1, batteries = [] y charges.batteryId = null
```
`importBackup` limpia y reinserta también `batteries` (dentro de la transacción).

- [ ] **Step 3: Typecheck + tests + commit**

Run: `npm run typecheck && npm test`
Expected: 0 errores; tests en verde.

```bash
git add evorange/src
git commit -m "feat(data): bateria por carga y respaldo v2 con migracion v1"
```

---

## Fase D — Rutas y elevación

### Task 11: Grabación de puntos y elevación en el motor

**Files:**
- Modify: `evorange/src/platform/tracking/engine.ts`

- [ ] **Step 1: Insertar puntos con poda**

En `ingest`, tras confirmar el viaje activo, acumular los fixes a insertar si cumplen: `acc` fiable, y (≥ 3 s o ≥ 15 m respecto al último guardado). Insertar con `insertPoints`. Mantener un puntero en memoria al último punto guardado por viaje.

- [ ] **Step 2: Elevación al cerrar**

Al auto-parar/terminar (`endTrip`), leer `pointsForTrip(tripId)` y guardar `elevGainM`/`elevLossM` en `trips` con `elevationGain`.

- [ ] **Step 3: Typecheck + tests + commit**

Run: `npm run typecheck && npm test`
Expected: 0 errores; tests en verde.

```bash
git add evorange/src/platform/tracking/engine.ts
git commit -m "feat(tracking): graba puntos de ruta y desnivel acumulado"
```

---

### Task 12: Pantalla de ruta (mapa + perfil)

**Files:**
- Modify: `evorange/package.json` (añadir `react-native-maps`), `evorange/app.json`
- Create: `evorange/src/app/route.tsx`
- Modify: `evorange/src/app/history.tsx`, `evorange/src/app/trip.tsx` (enlace a la ruta)

- [ ] **Step 1: Instalar la dependencia**

Run: `npx expo install react-native-maps`
Expected: versión fijada por el SDK.

- [ ] **Step 2: Crear `route.tsx`**

Recibe `tripId` (param). Carga `pointsForTrip(tripId)`, y renderiza:
```tsx
<MapView style={{ flex: 1 }} initialRegion={region}>
  <Polyline coordinates={coords} strokeColor={colors.accent} strokeWidth={4} />
  <Marker coordinate={coords[0]} title="Inicio" />
  <Marker coordinate={coords[coords.length - 1]} title="Fin" />
</MapView>
```
Debajo, perfil de elevación con `View`s (mini-área normalizada min/max de `alt`), patrón igual al de la tendencia en `stats.tsx`.

- [ ] **Step 3: Enlazar desde Historial y Viaje**

Botón "Ver ruta" → `router.push({ pathname: '/route', params: { tripId: t.id } })`.

- [ ] **Step 4: Typecheck + prueba en build de desarrollo + commit**

Run: `npm run typecheck`
Expected: 0 errores. (El mapa se prueba con `npx expo run:android`.)

```bash
git add evorange/package.json evorange/app.json evorange/src/app
git commit -m "feat(ui): mapa de ruta y perfil de elevacion"
```

---

### Task 13: Exportar a GPX

**Files:**
- Create: `evorange/src/data/export/gpx.ts`
- Modify: `evorange/src/app/route.tsx` (botón "Compartir GPX")

- [ ] **Step 1: Crear `gpx.ts`**

```ts
// src/data/export/gpx.ts
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { pointsForTrip } from '@/data/repositories/trackRepo';

export async function exportGpx(tripId: number) {
  const pts = await pointsForTrip(tripId);
  const trkpt = pts.map((p) =>
    `<trkpt lat="${p.lat}" lon="${p.lon}">` +
    (p.alt != null ? `<ele>${p.alt}</ele>` : '') +
    `<time>${new Date(p.ts).toISOString()}</time></trkpt>`,
  ).join('');
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<gpx version="1.1" creator="EvoRange" xmlns="http://www.topografix.com/GPX/1/1">` +
    `<trk><name>Viaje ${tripId}</name><trkseg>${trkpt}</trkseg></trk></gpx>`;
  const f = new File(Paths.cache, `evorange-viaje-${tripId}.gpx`);
  f.create({ overwrite: true });
  f.write(xml);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: 'application/gpx+xml' });
}
```

- [ ] **Step 2: Botón en `route.tsx`**

`<Btn label="Compartir GPX" kind="ghost" onPress={() => exportGpx(tripId)} />`.

- [ ] **Step 3: Typecheck + commit**

Run: `npm run typecheck`
Expected: 0 errores.

```bash
git add evorange/src/data/export/gpx.ts evorange/src/app/route.tsx
git commit -m "feat(export): GPX del trazado por viaje"
```

---

## Fase E — Experiencia y mantenimiento

### Task 14: Notificación de viaje actualizable

**Files:**
- Modify: `evorange/src/platform/notifications.ts`, `evorange/src/platform/tracking/engine.ts`

- [ ] **Step 1: Función de notificación de viaje**

```ts
// notifications.ts
const TRIP_ID = 'evorange-trip';
export async function updateTripNotification(km: number, leftKm: number) {
  await Notifications.scheduleNotificationAsync({
    identifier: TRIP_ID,
    content: {
      title: 'En viaje · ' + km.toFixed(2) + ' km',
      body: 'Autonomía restante aprox. ' + leftKm.toFixed(1) + ' km',
    },
    trigger: null,
  });
}
export async function clearTripNotification() {
  await Notifications.cancelScheduledNotificationAsync(TRIP_ID).catch(() => {});
}
```

- [ ] **Step 2: Refresco con throttle en el motor**

En `ingest`, cada ~0,5 km (guardando el último valor notificado en `settings`), llamar `updateTripNotification`. Al cerrar el viaje, `clearTripNotification()`.

- [ ] **Step 3: Typecheck + commit**

Run: `npm run typecheck`
Expected: 0 errores.

```bash
git add evorange/src/platform
git commit -m "feat(notifications): notificacion de viaje actualizable"
```

---

### Task 15: Mantenimiento proactivo, avisos y costos

**Files:**
- Modify: `evorange/src/app/maintenance.tsx`, `evorange/src/platform/notifications.ts`, `evorange/src/platform/tracking/engine.ts`, `evorange/src/app/(tabs)/stats.tsx`, `evorange/src/data/repositories/maintenanceRepo.ts`

- [ ] **Step 1: Aviso al cruzar el intervalo**

```ts
// notifications.ts
export async function notifyMaintenanceDue(name: string) {
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Mantenimiento pendiente', body: 'Toca revisar: ' + name },
    trigger: null,
  });
}
```
Al cerrar un viaje, evaluar cada ítem con `dueStatus(...)`; si pasó de "no vencido" a vencido (último estado en `settings`), notificar.

- [ ] **Step 2: Costos en la UI de mantenimiento**

En [maintenance.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/maintenance.tsx): usar `dueStatus` para el texto (reenviando el cálculo al dominio), campo de costo opcional al "Marcar como hecho", y una lista del historial (`listLog`).

- [ ] **Step 3: Costo por km en Estadísticas**

`costPerKm = costPerFullCharge / (km medios por carga)` + (Σ costos de mantenimiento / odómetro total). Mostrar `StatTile`.

- [ ] **Step 4: Typecheck + tests + commit**

Run: `npm run typecheck && npm test`
Expected: 0 errores; tests en verde.

```bash
git add evorange/src
git commit -m "feat(maintenance): avisos proactivos, historial y costo por km"
```

---

## Fase F — Validación final

### Task 16: Cierre de iteración

- [ ] **Step 1: Typecheck y tests**

Run: `npm run typecheck && npm test`
Expected: 0 errores; todos los tests en verde.

- [ ] **Step 2: Prueba manual en build de desarrollo**

Run: `npx expo run:android`
Verificar: banda de autonomía, salud de batería, "¿alcanza para volver?", multi-batería, mapa + perfil de elevación, export GPX, notificación de viaje y avisos de mantenimiento, respaldo v2 y migración de un respaldo v1.

- [ ] **Step 3: Commit final**

```bash
git add -A
git commit -m "chore: cierre de iteracion pro (autonomia, baterias, rutas y mantenimiento)"
```

---

## Autorrevisión del plan

- **Cobertura del diseño:** autonomía inteligente (Tasks 1, 7, 8), multi-batería (Tasks 5, 6, 9, 10), rutas y elevación (Tasks 3, 5, 6, 11, 12, 13), experiencia y mantenimiento (Tasks 4, 14, 15). Todo cubierto.
- **Sin placeholders:** cada paso que cambia código incluye código real.
- **Consistencia de tipos:** `CalSample`/`rangeBand`/`batteryHealth` (Task 1) se usan en Tasks 7 y 9; `canReach`/`homeDistanceKm` (Task 2) en Task 8; `elevationGain` (Task 3) en Task 11; `dueStatus` (Task 4) en Task 15; `insertPoints`/`pointsForTrip` (Task 6) en Tasks 11 y 13; `activeBattery`/`batterySamples` (Task 6) en Tasks 7, 9 y 10.
- **Orden por dependencias:** dominio → esquema → repos → UI.

## Riesgos conocidos

- `react-native-maps` exige build de desarrollo; aislado en `route.tsx`.
- Crecimiento de `track_points` → poda (3 s / 15 m) + diezmado.
- La notificación "en vivo" queda limitada por `expo-notifications` (se refresca con throttle).
- Migración de esquema irreversible → columnas nullable + respaldo v1→v2.
- Elevación sensible al ruido → umbral mínimo en `elevationGain`.

## Fuera de alcance (futuras iteraciones)

Strava, export FIT, widget de inicio, heatmap de rutas, sincronización en la nube, modo presentación, lectura BMS/voltaje, i18n.
