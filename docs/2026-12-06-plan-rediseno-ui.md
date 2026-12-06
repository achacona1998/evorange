# Plan — Rediseño de UI: jerarquía visual y héroe de autonomía

Fecha: 2026-12-06
Estado: implementado (Fases 1–5 completadas; verificación en verde; pendiente commit tras OK del usuario)
Alcance: todas las vistas

## 1. Objetivo

Hacer que **lo más importante destaque de un vistazo**. Hoy todas las tarjetas
tienen el mismo peso visual (mismo cristal, números parecidos), así que el ojo no
sabe dónde caer. El dato crítico de la app — **cuántos km te quedan** — debe ser
el protagonista absoluto.

Decisiones ya tomadas por el usuario:

- **Héroe:** anillo/medidor radial para la métrica principal.
- **Material:** menos cristal, más contraste (superficies sólidas oscuras).
- **Anillo:** dibujado con `react-native-svg` (dependencia oficial de Expo).
- **Alcance:** aplicar el lenguaje visual a **todas** las vistas.

## 2. Principios de diseño

1. **Un solo héroe por pantalla.** Un dato domina; el resto queda en segundo plano.
2. **Contraste antes que adorno.** Superficie sólida + texto claro por defecto;
   el cristal/blur se reserva al héroe, no se repite en todas las tarjetas.
3. **Color = significado.** Verde / ámbar / rojo (`levelColor`) comunican estado,
   no decoran.
4. **Jerarquía de acciones.** Un botón primario; los secundarios, discretos.
5. **Movimiento con propósito.** Transiciones suaves, sin saltos (curvas cubic-bezier
   donde aplique; animación sutil del arco).

## 3. Sistema visual (tokens)

En `src/ui/theme.ts`:

```ts
export const colors = {
  // ...existente: gradTop/Mid/Bottom, glass*, accent, accent2, ok, warn, crit

  // NUEVO — superficies sólidas (sustituyen al cristal en tarjetas normales)
  surface: "#141d2b",        // fondo de tarjeta sólida
  surfaceAlt: "#18222f",     // fila/segundo nivel
  surfaceBorder: "rgba(255,255,255,0.09)",

  // NUEVO — pista de barras/anillos
  track: "rgba(255,255,255,0.10)",

  // Ajuste de contraste de texto secundario
  muted: "#9fb0bd",          // antes #93a1ad
};
```

- El gradiente de fondo y los acentos no cambian (identidad de marca intacta).
- `bg` se mantiene para el fondo del `View` raíz.

## 4. Componentes

### 4.1 `src/ui/Surface.tsx` (nuevo)
Superficie sólida con borde definido y opcional acento lateral. Reemplaza a
`GlassSurface` en tarjetas normales.

Props: `children`, `style?`, `accent?` (color de borde/barra lateral), `tone?`
(`"default" | "alt"`).

### 4.2 `src/ui/RangeGauge.tsx` (nuevo — usa react-native-svg)
Anillo radial del héroe.

Props: `value: number` (km restantes), `total: number` (autonomía estimada),
`size?: number` (por defecto ~210), `label?: string`.

Detalles:
- Pista completa en `colors.track`; arco de progreso en `levelColor(pct)` con
  extremos redondeados (`strokeLinecap="round"`).
- Fracción = `clamp(value / total, 0..1)`; rotado -90° para arrancar arriba.
- Centro: número gigante + unidad "km" + etiqueta "autonomía restante".
- Animación sutil del arco al cambiar el valor (reanimated, `useAnimatedProps`).
- Estado vacío: "—" cuando no hay datos.

### 4.3 Ajustes en `src/ui/components.tsx`
- `Card` → sigue existiendo, pero pasa a renderizar **Surface sólida** por defecto;
  se añade prop `blur` solo para el héroe.
- `StatTile` → sobre `Surface`, número más contenido (segundo nivel).
- `Btn`: se añade variante **`soft`** (superficie sólida) para acciones secundarias,
  manteniendo `primary` (gradiente) y `ghost` (contorno). Nuevo tamaño `compact`.
- `Bar` → usa `colors.track` como pista.

## 5. Fases de ejecución

### Fase 1 — Base visual
- Instalar `react-native-svg` (`npx expo install react-native-svg`).
- Ampliar `theme.ts` (tokens nuevos + ajuste de `muted`).
- Crear `Surface.tsx` y `RangeGauge.tsx`.
- Actualizar `components.tsx` (`Card` sólida, `Btn` con `soft`, `StatTile`, `Bar`).
- **Criterio:** `typecheck` y `lint` en 0; la app no debe romperse en Web/Android
  (RangeGauge degrada a estado vacío si no hay datos).

### Fase 2 — Inicio (el héroe)
`src/app/(tabs)/index.tsx`:
- **Héroe:** `Card blur` con `RangeGauge` (km restantes al centro).
- Debajo del anillo: "de X km · Y km recorridos" y nota de estimación.
- **Franja de métricas** sobre `Surface`: SOC real (si BMS), km del ciclo, última carga.
- **Acciones:** 1 primario grande (Iniciar viaje / Ver viaje) + 3 secundarios `soft`
  (Carga completa, Calibrar, Mantenimiento).
- **Criterio:** el km restante domina visualmente; todo el texto es legible.

### Fase 3 — Pestañas restantes
- `history.tsx`: filas y cabeceras de sección sobre `Surface`; estados vacíos/deshacer intactos.
- `stats.tsx`: tiles y gráfico sobre `Surface`; pista de barras con `colors.track`.
- `settings.tsx`: agrupar en bloques `Surface` con título de sección; mejor contraste.
- **Criterio:** coherencia visual con Inicio; 0 regresiones funcionales.

### Fase 4 — Vistas apiladas
- `trip.tsx`: héroe `RangeGauge` en vivo + tiles de velocidad/tiempo.
- `trip-edit.tsx`: `Surface` + CTA primario.
- `calibrate.tsx`: `Surface` + vista previa del resultado destacada.
- `bms.tsx`: métricas en tiles `Surface` (SOC, voltaje, corriente, ciclos, temperatura).
- `maintenance.tsx`: filas `Surface` + barras de vencimiento con `track`.
- `permissions.tsx`: tarjetas de paso con estado por color (ok/warn).
- `battery-guide.tsx`: pasos numerados sobre `Surface`.
- `debug.tsx`: ajuste mínimo (solo coherencia de superficies).
- **Criterio:** mismo lenguaje visual en todas; nada de cristal innecesario.

### Fase 5 — Verificación y cierre
- `npm run typecheck` → 0.
- `npm run lint` → 0 errores / 0 avisos.
- `npx jest` → 47/47 (sin tocar lógica de dominio; los tests no deben cambiar).
- Revisión manual en dispositivo/build de prueba.
- Commit (Problema / Causa / Solución) tras OK del usuario.

## 6. Fuera de alcance

- No se toca lógica de dominio, datos, BMS ni notificaciones (solo presentación).
- No se cambian colores de marca ni el gradiente.
- No se añaden animaciones costosas en listas con scroll (rendimiento Android).

## 7. Riesgos y mitigación

| Riesgo | Mitigación |
| --- | --- |
| `react-native-svg` no disponible en el build | Es paquete oficial de Expo; requiere rebuild (ya previsto). |
| Animación del arco con reanimated genera fricción | Si complica, el arco se pinta estático (sin animación) sin cambiar el diseño. |
| Cambiar `muted` afecta a todas las vistas | Es un cambio intencional de contraste; se revisa en Fase 5. |
| Regresión visual en vistas no revisadas | Checklist por vista en Fases 3 y 4. |
