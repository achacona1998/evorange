# EvoRange Reborn — Rediseño Neumórfico y Nuevas Funciones

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar la UI de EvoRange en una consola física digital de alta tecnología, adoptando el neumorfismo puro, colores neones vibrantes y nuevas capacidades de visualización (Mapa y Estadísticas avanzadas).

**Architecture:** El rediseño se basa en una jerarquía visual clara donde los datos numéricos (LCD) y los relieves físicos dominan. Se centraliza el estilo en `theme.ts` para asegurar consistencia y se refactorizan los componentes base para eliminar el efecto "glass" en favor de superficies neumórficas sólidas.

**Tech Stack:** React Native 0.88, Expo 58, Expo Router, expo-symbols, react-native-svg, react-native-maps, drizzle-orm (sqlite).

---

## Mapa de Archivos

- **Modificar:** `src/ui/theme.ts` — Colores neón, sombras neumórficas, tipografía LCD.
- **Modificar:** `src/ui/components.tsx` — `Card`, `Btn`, `Chip`, `StatTile` con neumorfismo.
- **Modificar:** `src/ui/Surface.tsx` — Superficies neumórficas sólidas.
- **Modificar:** `src/ui/RangeGauge.tsx` — Rediseño visual de la rueda de rango.
- **Modificar:** `src/app/(tabs)/_layout.tsx` — Dock neumórfico inferior.
- **Modificar:** `src/app/(tabs)/index.tsx` — Dashboard Inicio inspirado en capturas.
- **Crear:** `src/app/(tabs)/map.tsx` — Nueva pestaña de mapa.
- **Modificar:** `src/app/(tabs)/stats.tsx` — Gráficos neón y tiles neumórficos.
- **Modificar:** `src/app/(tabs)/settings.tsx` — UI de ajustes física.

---

### Task 1: Identidad Visual (Theme y Fuentes)

**Files:**
- Modify: `src/ui/theme.ts`

- [ ] **Step 1: Actualizar colores y sombras neumórficas**

```ts
export const colors = {
  // Fondo Primario
  gradTop: "#0d1117",
  gradMid: "#0a0c10",
  gradBottom: "#000000",
  
  // Superficies Neumórficas
  surface: "#1c2736",
  surfaceAlt: "#141d2b",
  surfaceBorder: "rgba(255,255,255,0.03)",
  
  // Acentos Neón
  accent: "#00f2ff", // Cian Eléctrico
  accent2: "#39ff14", // Verde Neón
  crit: "#ff3131",    // Rojo Neón
  
  // Texto
  text: "#f4f7fa",
  muted: "#9fb0bd",
  
  bg: "#0a0c10",
};

export const neu = {
  out: "6px 6px 14px rgba(0,0,0,0.6), -4px -4px 10px rgba(255,255,255,0.05)",
  outSm: "3px 3px 7px rgba(0,0,0,0.55), -2px -2px 5px rgba(255,255,255,0.04)",
  in: "inset 4px 4px 9px rgba(0,0,0,0.65), inset -3px -3px 8px rgba(255,255,255,0.08)",
  inSm: "inset 2px 2px 5px rgba(0,0,0,0.6), inset -2px -2px 4px rgba(255,255,255,0.07)",
};
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/theme.ts
git commit -m "style: actualizar paleta de colores y sombras neumórficas"
```

---

### Task 2: Componentes Neumórficos Base

**Files:**
- Modify: `src/ui/components.tsx`
- Modify: `src/ui/Surface.tsx`

- [ ] **Step 1: Refactorizar `Btn` para eliminar Glass y usar Neumorfismo puro**

```tsx
export const Btn = ({ label, onPress, kind = "primary", size = "md" }) => {
  const isPrimary = kind === "primary";
  const textColor = isPrimary ? colors.accent : colors.text;
  
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.btnWrap,
        { boxShadow: pressed ? neu.in : neu.out },
        pressed && s.pressed
      ]}
    >
      <View style={[s.btn, size === "sm" && s.btnSm]}>
        <Text style={[s.btnText, { color: textColor }]}>{label}</Text>
      </View>
    </Pressable>
  );
};
```

- [ ] **Step 2: Actualizar `Chip` y `StatTile`**

```tsx
export const Chip = ({ label, active, onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      s.chip,
      {
        borderColor: active ? colors.accent : "transparent",
        boxShadow: active || pressed ? neu.inSm : neu.outSm,
      }
    ]}
  >
    <Text style={[s.chipText, active && { color: colors.accent }]}>{label}</Text>
  </Pressable>
);
```

- [ ] **Step 3: Commit**

```bash
git add src/ui/components.tsx src/ui/Surface.tsx
git commit -m "feat(ui): implementar botones y chips neumórficos puros"
```

---

### Task 3: Dashboard de Inicio "Reborn"

**Files:**
- Modify: `src/app/(tabs)/index.tsx`
- Modify: `src/ui/RangeGauge.tsx`

- [ ] **Step 1: Rediseñar `RangeGauge` con estilo LCD y Neón**

```tsx
// src/ui/RangeGauge.tsx
// Usar react-native-svg para el anillo con strokeDasharray
// Tipografía LCD para el valor central
```

- [ ] **Step 2: Reorganizar `index.tsx` en Grid 2x2 sin tarjetas**

```tsx
// Implementar el layout de la captura:
// - Velocímetro arriba
// - Odómetro pequeño debajo
// - Grid de Duración, Distancia, Velocidad Prom/Max con separadores de relieve
// - Botón COMIENZO neumórfico abajo
```

- [ ] **Step 3: Commit**

```bash
git add src/app/(tabs)/index.tsx src/ui/RangeGauge.tsx
git commit -m "feat(ui): rediseño total de la pantalla de inicio estilo consola"
```

---

### Task 4: Sección de Mapa y Navegación

**Files:**
- Create: `src/app/(tabs)/map.tsx`
- Modify: `src/app/(tabs)/_layout.tsx`

- [ ] **Step 1: Crear la pestaña de Mapa**

```tsx
import MapView from 'react-native-maps';
// Configurar estilo Dark Mode del mapa
// Añadir widgets neumórficos de velocidad y centrado
```

- [ ] **Step 2: Dock Neumórfico en `_layout.tsx`**

```tsx
// Custom TabBar con relieve neumórfico
// Animación de hundimiento al seleccionar pestaña
```

- [ ] **Step 3: Commit**

```bash
git add src/app/(tabs)/map.tsx src/app/(tabs)/_layout.tsx
git commit -m "feat: añadir pestaña de mapa y dock neumórfico"
```

---

### Task 5: Estadísticas y Ajustes Visuales

**Files:**
- Modify: `src/app/(tabs)/stats.tsx`
- Modify: `src/app/(tabs)/settings.tsx`

- [ ] **Step 1: Gráficos con gradientes neón en `stats.tsx`**

- [ ] **Step 2: Refactorizar `settings.tsx` para usar controles físicos encastrados**

- [ ] **Step 3: Commit**

```bash
git add src/app/(tabs)/stats.tsx src/app/(tabs)/settings.tsx
git commit -m "feat(ui): pulido visual de estadísticas y ajustes"
```

---

### Task 6: Verificación y Ajustes Finales

- [ ] **Step 1: Revisar contraste de tipografía LCD en todos los datos numéricos**
- [ ] **Step 2: Ejecutar `npm run typecheck` y `npm run lint`**
- [ ] **Step 3: Prueba final en dispositivo para verificar sombras en Android/iOS**
- [ ] **Step 4: Commit final**

```bash
git commit -m "chore: finalización del rediseño EvoRange Reborn"
```
