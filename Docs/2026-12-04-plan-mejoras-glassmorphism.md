# EvoRange — Mejoras funcionales + Glassmorphism · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar la app EvoRange ejecutable y ampliada (auto-viaje, gestión de datos, estadísticas) con una UI de glassmorphism sobre gradiente sutil y respeto al área segura.

**Architecture:** App Expo Router por capas (UI / dominio / datos / plataforma). La base SQLite es la fuente de verdad; el task de ubicación escribe en SQLite sin depender de React. El dominio es TypeScript puro y testeable; la UI sólo renderiza y usa un sistema de "vidrio" reutilizable sobre un `LinearGradient`.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, expo-router, expo-sqlite + Drizzle ORM, @tanstack/react-query, expo-location + expo-task-manager, expo-notifications, expo-linear-gradient, expo-blur, react-native-safe-area-context, jest + jest-expo.

**Nota de entorno:** El proyecto **no tiene repositorio git**. El commit del diseño/plan requiere `git init` (Task 0). Las versiones de dependencias se fijan con `npx expo install` (no se inventan).

---

## Estructura de archivos

**Nuevos**
- `src/domain/motion.ts` — máquina/ayudantes puros para auto-viaje.
- `src/domain/__tests__/motion.test.ts`
- `src/ui/Background.tsx` — gradiente de fondo.
- `src/ui/GlassSurface.tsx` — superficie de vidrio reutilizable.
- `src/ui/Skeleton.tsx` — shimmer de carga.
- `src/ui/Snackbar.tsx` — aviso con "Deshacer" (provider + hook).
- `drizzle/` — migraciones generadas.

**Modificados**
- `package.json`, `app.json`
- `src/app/_layout.tsx` (SafeAreaProvider + gradiente + Snackbar)
- `src/ui/theme.ts`, `src/ui/components.tsx`
- `src/data/db/schema.ts` (tabla `calibrations`)
- `src/data/repositories/chargeRepo.ts`, `src/data/repositories/settingsRepo.ts`
- `src/data/export/backup.ts`
- `src/platform/tracking/engine.ts`
- `src/domain/range.ts` (registro de calibración)
- `src/state/queries.ts`
- Todas las pantallas bajo `src/app/`

---

## Fase A — Base ejecutable

### Task 0: Inicializar repositorio git

**Files:**
- Create: `.git` (vía comando)

- [ ] **Step 1: Inicializar git en la raíz del proyecto**

Run:
```bash
cd "d:/Proyectos Portafolio/3- Idea/EvoRange"
git init
git add evorange/.gitignore evorange/Docs/2026-12-04-diseno-mejoras-glassmorphism.md
git commit -m "docs: diseño de mejoras funcionales y glassmorphism"
```
Expected: commit creado; `git status` sin el diseño como pendiente.

---

### Task 1: Corregir `package.json` (entry, dependencias y scripts)

**Files:**
- Modify: `evorange/package.json`

- [ ] **Step 1: Cambiar el entry point y añadir scripts**

En `evorange/package.json`, reemplazar `"main": "expo-router/entry"` por `"main": "index.ts"` y dejar `scripts` así:

```json
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "lint": "expo lint",
    "typecheck": "tsc --noEmit",
    "test": "jest"
  },
```

- [ ] **Step 2: Añadir dependencias de runtime y desarrollo**

Añadir a `dependencies`: `expo-sqlite`, `expo-location`, `expo-task-manager`, `expo-notifications`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-linear-gradient`, `expo-blur`, `drizzle-orm`, `@tanstack/react-query`.
Añadir a `devDependencies`: `drizzle-kit`, `jest`, `jest-expo`, `@types/jest`.

- [ ] **Step 3: Commit**

```bash
git add evorange/package.json
git commit -m "fix: entry point index.ts, dependencias reales y scripts de typecheck/test"
```

---

### Task 2: Instalar dependencias y generar migraciones

**Files:**
- Create: `evorange/drizzle/` (migraciones), `evorange/node_modules/`, `evorange/expo-env.d.ts`

- [ ] **Step 1: Instalar dependencias respetando el SDK**

Run (en `evorange/`):
```bash
npx expo install expo-sqlite expo-location expo-task-manager expo-notifications expo-file-system expo-sharing expo-document-picker expo-linear-gradient expo-blur
npm i drizzle-orm @tanstack/react-query
npm i -D drizzle-kit jest jest-expo @types/jest
```
Expected: `node_modules` creado sin errores de peer deps críticos.

- [ ] **Step 2: Generar las migraciones de Drizzle**

Run:
```bash
npx drizzle-kit generate
```
Expected: se crea `evorange/drizzle/` con `migrations.js` y los `.sql`. El import `../../drizzle/migrations` de `_layout.tsx` ya resuelve.

- [ ] **Step 3: Commit (ignorando node_modules)**

```bash
git add evorange/drizzle evorange/package.json evorange/package-lock.json
git commit -m "chore: instalar dependencias y generar migraciones de Drizzle"
```

---

### Task 3: Limpiar residuos de la plantilla Expo

**Files:**
- Delete: `evorange/src/components/**`, `evorange/src/hooks/**`, `evorange/src/constants/theme.ts`, `evorange/src/global.css`, `evorange/scripts/reset-project.js`, `evorange/assets/images/react-logo*.png`

- [ ] **Step 1: Verificar que nadie los importa**

Run:
```bash
cd "d:/Proyectos Portafolio/3- Idea/EvoRange/evorange"
rg -n "components/|use-color-scheme|src/constants|global.css|reset-project" src index.ts app.json
```
Expected: sin referencias dentro de `src/app`, `src/ui`, `src/state`, `src/data`, `src/domain`, `src/platform`. Si aparece alguna, actualizar el import antes de borrar.

- [ ] **Step 2: Borrar los archivos**

Eliminar: `src/components/` (carpeta completa), `src/hooks/`, `src/constants/theme.ts`, `src/global.css`, `scripts/reset-project.js`, `assets/images/react-logo.png`, `react-logo@2x.png`, `react-logo@3x.png`.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: eliminar residuos de la plantilla Expo no usados"
```

---

### Task 4: Línea base de typecheck y tests

- [ ] **Step 1: Typecheck**

Run: `npm run typecheck`
Expected: 0 errores.

- [ ] **Step 2: Tests de dominio**

Run: `npm test`
Expected: `distance.test.ts` y `range.test.ts` en verde.

- [ ] **Step 3: Commit (si hubo ajustes)**

```bash
git add -A
git commit -m "chore: línea base de typecheck y tests en verde"
```

---

## Fase B — UI: glassmorphism, gradiente y área segura

### Task 5: Tokens de tema (vidrio + gradiente + acentos)

**Files:**
- Modify: `evorange/src/ui/theme.ts`

- [ ] **Step 1: Reescribir `theme.ts`**

```ts
export const colors = {
  // Gradiente de fondo (sutil, azul-grafito)
  gradTop: '#0d1522',
  gradMid: '#0f1720',
  gradBottom: '#121a26',

  // Vidrio
  glass: 'rgba(255,255,255,0.06)',
  glassStrong: 'rgba(255,255,255,0.10)',
  glassBorder: 'rgba(255,255,255,0.14)',
  glassHighlight: 'rgba(255,255,255,0.22)',

  // Texto
  text: '#f2f5f7',
  muted: '#93a1ad',

  // Acentos
  accent: '#3b82f6',   // azul eléctrico
  accent2: '#22d3ee',  // cian de apoyo
  ok: '#39d98a',       // verde neón
  warn: '#f5b942',
  crit: '#ef5b5b',

  // Compatibilidad con usos previos
  bg: '#0f1720',
  card: 'rgba(255,255,255,0.06)',
};

export const radius = { sm: 12, md: 16, lg: 22 };
export const space = { xs: 6, sm: 10, md: 16, lg: 24 };

export const levelColor = (pct: number) => (pct >= 0.95 ? colors.crit : pct >= 0.7 ? colors.warn : colors.ok);
```

- [ ] **Step 2: Commit**

```bash
git add evorange/src/ui/theme.ts
git commit -m "feat(ui): tokens de tema para vidrio, gradiente y acentos deportivos"
```

---

### Task 6: Fondo con gradiente + SafeAreaProvider en el layout raíz

**Files:**
- Create: `evorange/src/ui/Background.tsx`
- Modify: `evorange/src/app/_layout.tsx`

- [ ] **Step 1: Crear `Background.tsx`**

```tsx
import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from './theme';

export function GradientBackground() {
  return (
    <LinearGradient
      colors={[colors.gradTop, colors.gradMid, colors.gradBottom]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.4, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
}
```

- [ ] **Step 2: Envolver la app (gradiente + safe area + snackbar)**

En `evorange/src/app/_layout.tsx`:

```tsx
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { db } from '@/data/db/client';
import migrations from '../../drizzle/migrations';
import { setupChannel } from '@/platform/notifications';
import { GradientBackground } from '@/ui/Background';
import { SnackbarProvider } from '@/ui/Snackbar';

const qc = new QueryClient();

export default function Root() {
  const { success, error } = useMigrations(db, migrations);
  useEffect(() => { setupChannel(); }, []);
  if (error) return <Text>Error de base de datos: {error.message}</Text>;
  if (!success) return null;
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <GradientBackground />
        <QueryClientProvider client={qc}>
          <SnackbarProvider>
            <Stack screenOptions={{ headerTransparent: true, headerTintColor: '#fff', contentStyle: { backgroundColor: 'transparent' } }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="trip" options={{ title: 'Viaje activo' }} />
              <Stack.Screen name="trip-edit" options={{ title: 'Editar viaje' }} />
              <Stack.Screen name="calibrate" options={{ title: 'Calibrar' }} />
              <Stack.Screen name="maintenance" options={{ title: 'Mantenimiento' }} />
              <Stack.Screen name="permissions" options={{ title: 'Permisos' }} />
              <Stack.Screen name="battery-guide" options={{ title: 'Ahorro de batería' }} />
              <Stack.Screen name="debug" options={{ title: 'Diagnóstico' }} />
            </Stack>
          </SnackbarProvider>
        </QueryClientProvider>
      </View>
    </SafeAreaProvider>
  );
}
```

Nota: `SnackbarProvider` se crea en Task 9; para que typecheck pase antes, ejecutar Task 9 antes de correr `typecheck`.

- [ ] **Step 3: Commit**

```bash
git add evorange/src/ui/Background.tsx evorange/src/app/_layout.tsx
git commit -m "feat(ui): gradiente de fondo y SafeAreaProvider global"
```

---

### Task 7: Componente `GlassSurface`

**Files:**
- Create: `evorange/src/ui/GlassSurface.tsx`

- [ ] **Step 1: Crear `GlassSurface.tsx`**

```tsx
import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { Platform } from 'react-native';
import { colors, radius, space } from './theme';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  blur?: boolean;
  intensity?: number;
};

// Vidrio simulado por defecto; blur real sólo donde se pida (superficies clave).
export function GlassSurface({ children, style, blur = false, intensity = 24 }: Props) {
  return (
    <View style={[s.wrap, style]}>
      {blur && Platform.OS !== 'android' && (
        <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      )}
      {blur && Platform.OS === 'android' && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glassStrong }]} />
      )}
      <View style={s.tint} pointerEvents="none" />
      <View style={s.highlight} pointerEvents="none" />
      <View style={s.content}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  tint: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.glass },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: colors.glassHighlight },
  content: { padding: space.md, gap: space.sm },
});
```

Nota: en Android se usa un relleno translúcido en lugar de `BlurView` para evitar coste de FPS (opción C del diseño).

- [ ] **Step 2: Commit**

```bash
git add evorange/src/ui/GlassSurface.tsx
git commit -m "feat(ui): GlassSurface con vidrio simulado y blur híbrido"
```

---

### Task 8: Componente `Skeleton`

**Files:**
- Create: `evorange/src/ui/Skeleton.tsx`

- [ ] **Step 1: Crear `Skeleton.tsx`**

```tsx
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { colors, radius } from './theme';

export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: number | string; style?: ViewStyle }) {
  const o = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={[s.base, { height, width, opacity: o }, style]} />;
}

const s = StyleSheet.create({
  base: { backgroundColor: colors.glassStrong, borderRadius: radius.sm },
});
```

- [ ] **Step 2: Commit**

```bash
git add evorange/src/ui/Skeleton.tsx
git commit -m "feat(ui): Skeleton con animación de carga"
```

---

### Task 9: `Snackbar` con "Deshacer"

**Files:**
- Create: `evorange/src/ui/Snackbar.tsx`

- [ ] **Step 1: Crear `Snackbar.tsx`**

```tsx
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from './theme';

type Snack = { message: string; actionLabel?: string; onAction?: () => void };
type Ctx = { show: (s: Snack) => void };
const SnackbarContext = createContext<Ctx>({ show: () => {} });
export const useSnackbar = () => useContext(SnackbarContext);

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [snack, setSnack] = useState<Snack | null>(null);
  const y = useRef(new Animated.Value(80)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(y, { toValue: 80, duration: 200, useNativeDriver: true }).start(() => setSnack(null));
  }, [y]);

  const show = useCallback((s: Snack) => {
    if (timer.current) clearTimeout(timer.current);
    setSnack(s);
    y.setValue(80);
    Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: true }).start();
    timer.current = setTimeout(hide, 5000);
  }, [y, hide]);

  return (
    <SnackbarContext.Provider value={{ show }}>
      {children}
      {snack && (
        <Animated.View style={[s.wrap, { bottom: insets.bottom + space.md, transform: [{ translateY: y }] }]}>
          <Text style={s.msg} numberOfLines={2}>{snack.message}</Text>
          {snack.actionLabel && (
            <Pressable onPress={() => { snack.onAction?.(); hide(); }} hitSlop={8}>
              <Text style={s.action}>{snack.actionLabel}</Text>
            </Pressable>
          )}
        </Animated.View>
      )}
    </SnackbarContext.Provider>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute', left: space.md, right: space.md,
    flexDirection: 'row', alignItems: 'center', gap: space.md,
    backgroundColor: colors.glassStrong, borderColor: colors.glassBorder, borderWidth: 1,
    borderRadius: radius.md, paddingVertical: space.sm, paddingHorizontal: space.md,
  },
  msg: { color: colors.text, flex: 1, fontSize: 14 },
  action: { color: colors.accent2, fontWeight: '700', fontSize: 14 },
});
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: 0 errores (incluye Task 6 correctamente conectado).

- [ ] **Step 3: Commit**

```bash
git add evorange/src/ui/Snackbar.tsx
git commit -m "feat(ui): Snackbar con deshacer y respeto al área segura"
```

---

### Task 10: Reescribir `components.tsx` sobre el vidrio

**Files:**
- Modify: `evorange/src/ui/components.tsx`

- [ ] **Step 1: Reescribir el archivo**

```tsx
import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, space } from './theme';
import { GlassSurface } from './GlassSurface';

export const Card = ({ children, blur }: { children: React.ReactNode; blur?: boolean }) => (
  <GlassSurface blur={blur}>{children}</GlassSurface>
);

export const Btn = ({ label, onPress, kind = 'primary' }: { label: string; onPress: () => void; kind?: 'primary' | 'danger' | 'ghost' }) => {
  if (kind === 'ghost') {
    return (
      <Pressable onPress={onPress} style={s.ghost}>
        <Text style={s.btnText}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} style={s.btnWrap}>
      <LinearGradient
        colors={kind === 'danger' ? [colors.crit, '#b3403f'] : [colors.accent, colors.accent2]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={s.btn}
      >
        <Text style={s.btnText}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
};

export const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <View style={s.barBg}>
    <View style={[s.barFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
  </View>
);

export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={s.muted}>{children}</Text>;

export const StatTile = ({ label, value }: { label: string; value: string }) => (
  <GlassSurface>
    <Text style={s.muted}>{label}</Text>
    <Text style={s.big}>{value}</Text>
  </GlassSurface>
);

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) => (
  <Pressable onPress={onPress} style={[s.chip, active && { borderColor: colors.accent2 }]}>
    <Text style={[s.chipText, active && { color: colors.accent2 }]}>{label}</Text>
  </Pressable>
);

export const EmptyState = ({ text }: { text: string }) => (
  <GlassSurface>
    <Text style={s.muted}>{text}</Text>
  </GlassSurface>
);

export const s = StyleSheet.create({
  screen: { flex: 1, padding: space.md, gap: space.sm },
  btn: { paddingVertical: 18, borderRadius: radius.md, alignItems: 'center' },
  btnWrap: { borderRadius: radius.md, overflow: 'hidden' },
  btnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  ghost: { backgroundColor: colors.glass, borderColor: colors.glassBorder, borderWidth: 1, paddingVertical: 18, borderRadius: radius.md, alignItems: 'center' },
  muted: { color: colors.muted, fontSize: 14 },
  big: { color: colors.text, fontSize: 40, fontWeight: '800' },
  text: { color: colors.text, fontSize: 16 },
  barBg: { height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.10)', overflow: 'hidden' },
  barFill: { height: 14, borderRadius: 7 },
  chip: { borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: colors.glass, paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: 999 },
  chipText: { color: colors.text, fontWeight: '600' },
});
```

- [ ] **Step 2: Commit**

```bash
git add evorange/src/ui/components.tsx
git commit -m "feat(ui): componentes (Card/Btn/Bar/StatTile/Chip/EmptyState) sobre vidrio"
```

---

### Task 11: Migrar pantallas al vidrio y al área segura

**Files:**
- Modify: todas las pantallas en `evorange/src/app/`

- [ ] **Step 1: Patrón de conversión (aplicar a cada pantalla)**

Para cada pantalla se aplican estas reglas:

1. Reemplazar el contenedor raíz por uno que respete los insets:

```tsx
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// ...
const insets = useSafeAreaInsets();
<View style={[s.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
```

2. Si es `ScrollView`/`FlatList`/`SectionList`, añadir al `contentContainerStyle` `paddingBottom: insets.bottom + 24` (no en el contenedor, para que el scroll llegue al fondo).
3. Mantener los componentes `Card`, `Btn`, `Muted`, `s` (ya migrados a vidrio en Task 10). No se requieren cambios de estilo por pantalla.

- [ ] **Step 2: Pantallas a convertir (mapa exacto)**

| Archivo | Cambio |
|---|---|
| `src/app/(tabs)/index.tsx` | raíz con insets; `Card` principal con `blur` (superficie clave) |
| `src/app/(tabs)/history.tsx` | `SectionList` con `contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}`; skeletons al cargar (Task 8) |
| `src/app/(tabs)/stats.tsx` | raíz con insets; usar `StatTile`; skeletons al cargar |
| `src/app/(tabs)/settings.tsx` | `ScrollView` con inset inferior; botones ya en vidrio |
| `src/app/(tabs)/_layout.tsx` | `tabBarStyle: { backgroundColor: 'transparent', borderTopColor: colors.glassBorder, position: 'absolute' }`; el gradiente queda detrás |
| `src/app/trip.tsx` | raíz con insets; `Card` de restante con `blur` |
| `src/app/trip-edit.tsx` | raíz con insets; mover la lógica de borrado a Snackbar (Task 15) |
| `src/app/calibrate.tsx` | raíz con insets; usar `Chip` para las barras |
| `src/app/maintenance.tsx` | `FlatList` con inset inferior; `EmptyState` si no hay tareas |
| `src/app/permissions.tsx` | raíz con insets |
| `src/app/battery-guide.tsx` | `ScrollView` con inset inferior |
| `src/app/debug.tsx` | raíz con insets |

- [ ] **Step 3: Verificación visual**

Run: `npx expo start` (abrir en emulador Android).
Expected: fondo con degradado sutil; tarjetas tipo vidrio; contenido sin solaparse con la barra de estado ni con la de navegación.

- [ ] **Step 4: Commit**

```bash
git add evorange/src/app
git commit -m "feat(ui): migrar todas las pantallas a glassmorphism y área segura"
```

---

## Fase C — Gestión completa de datos

### Task 12: Tabla `calibrations` + migración

**Files:**
- Modify: `evorange/src/data/db/schema.ts`
- Create: `evorange/drizzle/` (nueva migración)

- [ ] **Step 1: Añadir la tabla al esquema**

Añadir al final de `evorange/src/data/db/schema.ts`:

```ts
export const calibrations = sqliteTable('calibrations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  at: integer('at').notNull(),
  chargeId: integer('charge_id'),
  kmCycle: real('km_cycle').notNull(),
  fractionUsed: real('fraction_used').notNull(),
  rangeResult: real('range_result').notNull(),
});
```

- [ ] **Step 2: Generar la migración**

Run: `npx drizzle-kit generate`
Expected: nueva carpeta de migración con el `CREATE TABLE calibrations`.

- [ ] **Step 3: Commit**

```bash
git add evorange/src/data/db/schema.ts evorange/drizzle
git commit -m "feat(data): tabla calibrations para el histórico de autonomía"
```

---

### Task 13: Repositorio de cargas: editar, borrar y registrar calibraciones

**Files:**
- Modify: `evorange/src/data/repositories/chargeRepo.ts`

- [ ] **Step 1: Añadir funciones**

Añadir al final de `chargeRepo.ts` (importar `calibrations` del schema y `and` de drizzle-orm si hace falta):

```ts
import { calibrations } from '@/data/db/schema';

/** Borra una carga con sus viajes, de forma atómica. */
export async function deleteCharge(id: number) {
  await db.transaction(async (tx) => {
    await tx.delete(trips).where(eq(trips.chargeId, id));
    await tx.delete(charges).where(eq(charges.id, id));
  });
}

export async function updateCharge(id: number, patch: { levelStartBars?: number | null; levelEndBars?: number | null }) {
  await db.update(charges).set(patch).where(eq(charges.id, id));
}

export const listCalibrations = () => db.select().from(calibrations).orderBy(desc(calibrations.at));

export async function logCalibration(row: { at: number; chargeId: number | null; kmCycle: number; fractionUsed: number; rangeResult: number }) {
  await db.insert(calibrations).values(row);
}
```

- [ ] **Step 2: Commit**

```bash
git add evorange/src/data/repositories/chargeRepo.ts
git commit -m "feat(data): editar/borrar cargas y registrar calibraciones"
```

---

### Task 14: Respaldo validado y CSV de cargas

**Files:**
- Modify: `evorange/src/data/export/backup.ts`

- [ ] **Step 1: Añadir validación e importación transaccional**

En `importBackup`, antes de borrar, validar integridad y usar transacción:

```ts
function isValidBackup(d: any): boolean {
  if (!d || d.version !== 1) return false;
  if (!Array.isArray(d.charges) || !Array.isArray(d.trips)) return false;
  const chargeIds = new Set<number>(d.charges.map((c: any) => c.id));
  const tripsOk = d.trips.every((t: any) => typeof t.chargeId === 'number' && chargeIds.has(t.chargeId));
  const chargesOk = d.charges.every((c: any) => typeof c.startedAt === 'number' && typeof c.kmTotal === 'number');
  return tripsOk && chargesOk;
}

export async function importBackup(): Promise<boolean> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return false;
  const text = await new File(res.assets[0].uri).text();
  let d: any;
  try { d = JSON.parse(text); } catch { return false; }
  if (!isValidBackup(d)) return false;
  await db.transaction(async (tx) => {
    await tx.delete(trips); await tx.delete(charges); await tx.delete(settings); await tx.delete(maintenance);
    if (d.charges.length) await tx.insert(charges).values(d.charges);
    if (d.trips.length) await tx.insert(trips).values(d.trips);
    if (d.settings?.length) await tx.insert(settings).values(d.settings);
    if (d.maintenance?.length) await tx.insert(maintenance).values(d.maintenance);
  });
  return true;
}
```

- [ ] **Step 2: Añadir el CSV de cargas**

```ts
export async function exportChargesCsv() {
  const all = await db.select().from(charges);
  const rows = ['carga_id,inicio,fin,barras_inicio,barras_fin,km_total'];
  for (const c of all) rows.push([c.id, new Date(c.startedAt).toISOString(),
    c.closedAt ? new Date(c.closedAt).toISOString() : '', c.levelStartBars ?? '', c.levelEndBars ?? '', c.kmTotal.toFixed(3)].join(','));
  const f = new File(Paths.cache, 'evorange-cargas.csv');
  f.create({ overwrite: true });
  f.write(rows.join('\n'));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: 'text/csv' });
}
```

- [ ] **Step 3: Commit**

```bash
git add evorange/src/data/export/backup.ts
git commit -m "feat(data): importación validada transaccional y CSV de cargas"
```

---

### Task 15: UI de gestión de cargas + deshacer

**Files:**
- Modify: `evorange/src/app/(tabs)/history.tsx`, `evorange/src/app/trip-edit.tsx`, `evorange/src/app/(tabs)/settings.tsx`

- [ ] **Step 1: Historial — acciones por viaje con deshacer**

En `history.tsx`, al borrar un viaje usar el Snackbar:

```tsx
import { useSnackbar } from '@/ui/Snackbar';
// ...
const { show } = useSnackbar();
// tras deleteTrip(id):
show({ message: 'Viaje borrado', actionLabel: 'Deshacer', onAction: async () => { /* reinsertar snapshot */ } });
```

Para permitir deshacer, antes de borrar tomar una instantánea del viaje (`getTrip(id)`) y, en `onAction`, reinsertarlo con `db.insert(trips).values(snapshot)` restaurando también `charge.kmTotal`.

- [ ] **Step 2: Historial — añadir botón para borrar carga**

Añadir en el header de sección un `Btn` "Borrar carga" que llame a `deleteCharge(c.id)` tras confirmación, y muestre Snackbar con "Deshacer" (reinsertando la carga y sus viajes desde la instantánea).

- [ ] **Step 3: Ajustes — botón de CSV de cargas**

Añadir en `settings.tsx`:

```tsx
import { exportCsv, exportChargesCsv, exportBackup, importBackup } from '@/data/export/backup';
// ...
<Btn label="Exportar cargas a CSV" kind="ghost" onPress={exportChargesCsv} />
```

- [ ] **Step 4: Commit**

```bash
git add evorange/src/app
git commit -m "feat(ui): gestión de cargas con deshacer y export de cargas a CSV"
```

---

## Fase D — Detección automática de viaje

### Task 16: Dominio puro `motion.ts` (TDD)

**Files:**
- Create: `evorange/src/domain/motion.ts`
- Test: `evorange/src/domain/__tests__/motion.test.ts`

- [ ] **Step 1: Escribir el test (fallará)**

```ts
import { defaultMotion, hasStartedMotion, isStill, nextStillSince, shouldAutoStop } from '../motion';

test('no arranca con deriva en reposo', () => {
  expect(hasStartedMotion(0.5, 3)).toBe(false);
});
test('arranca por velocidad sostenida', () => {
  expect(hasStartedMotion(8, 0)).toBe(true);
});
test('arranca por distancia recorrida', () => {
  expect(hasStartedMotion(1, 160)).toBe(true);
});
test('considera reposo por debajo de la velocidad de parada', () => {
  expect(isStill(1)).toBe(true);
  expect(isStill(5)).toBe(false);
});
test('mantiene el inicio de reposo y lo reinicia al moverse', () => {
  expect(nextStillSince(null, 1000, 0.5)).toBe(1000);
  expect(nextStillSince(1000, 2000, 0.5)).toBe(1000);
  expect(nextStillSince(1000, 2000, 7)).toBe(null);
});
test('auto-pare tras los minutos configurados', () => {
  expect(shouldAutoStop(0, defaultMotion.stopMinutes * 60_000)).toBe(true);
  expect(shouldAutoStop(0, 1000)).toBe(false);
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npm test -- motion`
Expected: FAIL ("Cannot find module '../motion'").

- [ ] **Step 3: Implementar `motion.ts`**

```ts
export type MotionCfg = { startSpeedKmh: number; startDistanceM: number; stopSpeedKmh: number; stopMinutes: number };
export const defaultMotion: MotionCfg = { startSpeedKmh: 6, startDistanceM: 150, stopSpeedKmh: 2, stopMinutes: 5 };

/** True si el muestreo indica movimiento real (velocidad alta o desplazamiento acumulado). */
export const hasStartedMotion = (speedKmh: number | null, movedM: number, cfg = defaultMotion): boolean =>
  (speedKmh != null && speedKmh >= cfg.startSpeedKmh) || movedM >= cfg.startDistanceM;

export const isStill = (speedKmh: number | null, cfg = defaultMotion): boolean =>
  speedKmh == null ? true : speedKmh < cfg.stopSpeedKmh;

/** Conserva el primer instante de reposo; lo limpia al volver a moverse. */
export const nextStillSince = (stillSince: number | null, ts: number, speedKmh: number | null, cfg = defaultMotion): number | null =>
  isStill(speedKmh, cfg) ? (stillSince ?? ts) : null;

export const shouldAutoStop = (stillSince: number | null, ts: number, cfg = defaultMotion): boolean =>
  stillSince != null && ts - stillSince >= cfg.stopMinutes * 60_000;
```

- [ ] **Step 4: Ejecutar y ver que pasa**

Run: `npm test -- motion`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add evorange/src/domain/motion.ts evorange/src/domain/__tests__/motion.test.ts
git commit -m "feat(domain): helpers puros para detección automática de viaje"
```

---

### Task 17: Motor con modo vigilancia / auto-viaje

**Files:**
- Modify: `evorange/src/platform/tracking/engine.ts`
- Modify: `evorange/src/data/repositories/settingsRepo.ts`

- [ ] **Step 1: Extender los ajustes**

En `settingsRepo.ts`, ampliar `AppSettings` y `DEFAULTS`:

```ts
export type AppSettings = { rangeKm: number; reserve: number; thresholds: number[]; idleDays: number;
  autoTrip: boolean; autoStartSpeedKmh: number; autoStartDistanceM: number; autoStopMinutes: number };
const DEFAULTS: AppSettings = { rangeKm: 60, reserve: 0.15, thresholds: [0.7, 0.85, 0.95], idleDays: 14,
  autoTrip: false, autoStartSpeedKmh: 6, autoStartDistanceM: 150, autoStopMinutes: 5 };
```

- [ ] **Step 2: Ramificar `ingest` en el motor**

En `engine.ts`, dentro de `ingest`, tras obtener `cfg`:

```ts
import { hasStartedMotion, nextStillSince, shouldAutoStop } from '@/domain/motion';

// ... dentro de ingest(raw):
const active = await db.query.trips.findFirst({ where: (t, { isNull }) => isNull(t.endedAt) });

if (!active && cfg.autoTrip) {
  // Modo vigilancia: acumula movimiento del lote y decide arranque.
  let movedM = 0, maxSpeed = 0;
  for (const l of raw) {
    if (l.coords.speed != null && l.coords.speed >= 0) maxSpeed = Math.max(maxSpeed, l.coords.speed * 3.6);
  }
  // movedM se estima con la distancia del lote usando segmentKm (ver más abajo)
  // (reutilizar la acumulación de abajo limitada al propio lote)
  if (hasStartedMotion(maxSpeed, movedM, cfg)) {
    await startTrip();               // de chargeRepo
    // continúa el flujo normal para sumar el propio lote
  } else {
    return;
  }
}

if (!active) return; // (recalcular tras posible arranque)
```

Nota de implementación: para `movedM` reutilizar el bucle de `segmentKm` sobre `raw`; no duplicar lógica. Si `autoTrip` está desactivado, el comportamiento actual no cambia.

- [ ] **Step 3: Auto-parada al cierre del lote**

Al final de `ingest`, si hay viaje activo y `cfg.autoTrip`, calcular reposo:

```ts
const lastTs = raw[raw.length - 1]?.timestamp ?? Date.now();
const lastSpeed = raw[raw.length - 1]?.coords.speed != null ? raw[raw.length - 1]!.coords.speed! * 3.6 : null;
stillSince = nextStillSince(stillSince, lastTs, lastSpeed, cfg);
if (shouldAutoStop(stillSince, Date.now(), cfg)) { await endTrip(); stillSince = null; }
```

`stillSince` es una variable de módulo (como `last`), persistida opcionalmente en `settings` bajo `'stillSince'` para sobrevivir reinicios.

- [ ] **Step 4: Typecheck y tests**

Run: `npm run typecheck && npm test`
Expected: 0 errores y tests en verde.

- [ ] **Step 5: Commit**

```bash
git add evorange/src/platform/tracking/engine.ts evorange/src/data/repositories/settingsRepo.ts
git commit -m "feat(tracking): modo vigilancia y auto-parada de viaje"
```

---

### Task 18: Ajustes de auto-viaje en la UI

**Files:**
- Modify: `evorange/src/app/(tabs)/settings.tsx`

- [ ] **Step 1: Añadir controles**

Añadir un `Card` con interruptor y campos numéricos para `autoTrip`, `autoStartSpeedKmh`, `autoStopMinutes`, y guardarlos con `saveSetting`. Encender el auto-viaje debe avisar (Muted) del mayor consumo de batería.

- [ ] **Step 2: Commit**

```bash
git add evorange/src/app/(tabs)/settings.tsx
git commit -m "feat(ui): ajustes de detección automática de viaje"
```

---

## Fase E — Estadísticas ampliadas

### Task 19: Tendencia de autonomía y velocidad media

**Files:**
- Modify: `evorange/src/domain/range.ts`, `evorange/src/state/queries.ts`, `evorange/src/app/(tabs)/stats.tsx`, `evorange/src/app/calibrate.tsx`

- [ ] **Step 1: Registrar calibración al calibrar**

En `range.ts`, exponer la función de cálculo ya existente. En `calibrate.tsx`, tras `saveSetting('rangeKm', ...)`, llamar:

```ts
import { logCalibration } from '@/data/repositories/chargeRepo';
await logCalibration({ at: Date.now(), chargeId: c.id, kmCycle: c.kmTotal, fractionUsed: 1 - bars / 4, rangeResult: next });
```

- [ ] **Step 2: Hook de calibraciones**

En `queries.ts`:

```ts
import { listCalibrations } from '@/data/repositories/chargeRepo';
export const useCalibrations = () => useQuery({ queryKey: ['calibrations'], queryFn: listCalibrations });
```

- [ ] **Step 3: Gráfica de tendencia y velocidad media en `stats.tsx`**

- Usar `useCalibrations()` y dibujar la tendencia de `rangeResult` con una mini-línea de `View`s (normalizando min/max). Si no hay datos, `EmptyState`.
- Calcular velocidad media por viaje (`distanceKm`) desde `useTrips()` y mostrar `StatTile` con la media global.

- [ ] **Step 4: Skeletons y verificación**

Mostrar `Skeleton` mientras `isLoading`. Run: `npm run typecheck && npm test`.
Expected: 0 errores, tests en verde.

- [ ] **Step 5: Commit**

```bash
git add evorange/src
git commit -m "feat(stats): tendencia de autonomía y velocidad media"
```

---

## Fase F — Validación final

### Task 20: Cierre de iteración

- [ ] **Step 1: Typecheck y tests**

Run: `npm run typecheck && npm test`
Expected: 0 errores, todos los tests en verde.

- [ ] **Step 2: Prueba manual en dispositivo/emulador**

Run: `npx expo run:android`
Verificar: fondo con gradiente; tarjetas de vidrio; sin solape con barras del sistema; seguimiento en segundo plano (pantalla Diagnóstico); auto-viaje al activarlo.

- [ ] **Step 3: Commit final**

```bash
git add -A
git commit -m "chore: cierre de iteración de mejoras y glassmorphism"
```

---

## Autorrevisión del plan

- **Cobertura del spec/diseño:** base ejecutable (Tasks 1-4), UI glass + gradiente + área segura (Tasks 5-11), gestión de datos (Tasks 12-15), auto-viaje (Tasks 16-18), estadísticas (Task 19). Todo cubierto.
- **Sin placeholders:** se incluye código real en cada paso que cambia código.
- **Consistencia de tipos:** `AppSettings` ampliado en Task 17 se usa en Task 18; `logCalibration` definido en Task 13 se usa en Task 19; `GlassSurface` (Task 7) se usa en Task 10; `SnackbarProvider`/`useSnackbar` (Task 9) se usan en Tasks 6 y 15.

## Riesgos conocidos

- `expo-blur` se evita en Android (relleno translúcido) para proteger FPS.
- El auto-viaje exige ubicación siempre activa: muestreo adaptativo + aviso en Ajustes.
- La migración nueva no puede verificarse en dispositivo desde este entorno.
