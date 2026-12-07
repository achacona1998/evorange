# Spec — Sistema de botones: Glass + Neumorfismo

- **Fecha:** 2026-12-07
- **Proyecto:** EvoRange (React Native + Expo + TypeScript)
- **Estado:** Aprobado (bases fijadas; pendiente de implementación)

---

## 1. Objetivo

Unificar **todos** los botones de la app bajo un mismo acabado visual: **vidrio
simulado + neumorfismo**. El objetivo es un estilo propio y novedoso donde el
**rol del botón solo define el color**; la estructura, el relieve y el material
son idénticos en todos.

## 2. Decisiones confirmadas

| Tema              | Decisión                                                                         |
| ----------------- | -------------------------------------------------------------------------------- |
| Técnica de vidrio | **Vidrio simulado** (translúcido + borde luminoso + línea de luz). Sin `BlurView`. |
| Color             | **Vidrio tintado por rol**: el relleno toma el color del rol en baja opacidad.     |
| Relieve           | **Uniforme** para todos (mismo `out` en reposo, mismo `in` al pulsar).             |
| Contraste         | **Velo interior semi-opaco** detrás del texto para garantizar legibilidad.         |

## 3. Fundamento

La app ya tiene las dos piezas que necesitamos, por lo que no se reinventa nada:

- **Vidrio simulado** — `src/ui/GlassSurface.tsx`: relleno `colors.glass`, borde
  `colors.glassBorder` y una línea de luz superior `colors.glassHighlight`.
- **Neumorfismo** — `src/ui/theme.ts` (`neu.out`, `neu.in`) mediante `boxShadow`
  (New Architecture / RN 0.88), ya usado hoy en `Btn`, `Chip` e `IconButton`.

El principio del acabado es un **panel de vidrio "flotando"**: sombra exterior
difusa (relieve), línea de luz arriba (vidrio) y hundido interior al pulsar
(neumorfismo). No es el neumorfismo clásico de "mismo material que el fondo":
es vidrio inflado.

## 4. Estructura de capas (idéntica para todos los botones)

```
Pressable          → boxShadow neu.out · al pulsar neu.in + scale 0.98
 ├─ relleno       → vidrio tintado por rol (translúcido)
 ├─ highlight     → línea de luz superior (glassHighlight, 1px)
 ├─ velo          → capa interior semi-opaca (contraste del texto)
 └─ contenido     → texto / icono
```

- **`overflow: hidden`** en el contenedor para recortar el vidrio a las esquinas.
- **`pointerEvents="none"`** en las capas decorativas (highlight/velo).
- El **hundido** al pulsar usa el mismo `neu.in` para todos los roles.

## 5. Tokens propuestos (`src/ui/theme.ts`)

```ts
// Vidrio de botones: tinte por rol + borde/glow.
export const glass = {
  primary: {
    tintFrom: "rgba(59,130,246,0.22)", // accent @ 22%
    tintTo: "rgba(34,211,238,0.18)",   // accent2 @ 18%
    border: "rgba(34,211,238,0.45)",   // glow accent2
  },
  danger: {
    tintFrom: "rgba(239,91,91,0.24)",  // crit @ 24%
    tintTo: "rgba(239,91,91,0.14)",
    border: "rgba(239,91,91,0.50)",
  },
  neutral: {
    tintFrom: "rgba(255,255,255,0.07)",
    tintTo: "rgba(255,255,255,0.04)",
    border: colors.glassBorder,
  },
};

// Velo interior: asegura contraste del texto sobre el vidrio translúcido.
export const veil = "rgba(11,18,28,0.32)";
```

> Los valores son un punto de partida y se ajustan en validación visual.

## 6. Color por rol (única variable)

| Rol                     | Tinte del vidrio | Borde/glow        | Texto/icono  |
| ----------------------- | ---------------- | ----------------- | ------------ |
| **Primario**            | `accent` → `accent2` | `accent2` @ 45%   | `#fff`       |
| **Peligro**             | `crit` @ 24%     | `crit` @ 50%      | `#fff`       |
| **Secundario** (ghost/soft) | blanco @ 7%  | `glassBorder`     | `#f4f7fa`    |
| **Activo** (Chip)       | neutro           | `accent2` @ 100%  | `accent2`    |
| **IconButton**          | neutro           | `surfaceBorder`   | rol (`muted` / `crit`) |

- El **degradado** se mantiene **solo en Primario** (relleno `tintFrom → tintTo`).
- El resto de roles usan **tinte plano**.
- El color de selección de un Chip no cambia su estructura, solo borde y texto.

## 7. Casos especiales

- **`Btn` (primary / danger / ghost / soft):** misma capa de vidrio; cambia el rol.
- **`Chip`:** hereda el acabado; activo = borde + texto `accent2`.
- **`IconButton`:** mismo vidrio en formato circular 40×40; color solo en el icono.
- **Acción de `Snackbar` ("Deshacer"):** mismo vidrio en formato píldora.

## 8. Fuera de alcance (no son "botones")

- `Switch` nativo (Ajustes, BMS): se deja como control de sistema.
- Barra de pestañas (`Tabs`): es navegación, no se toca su acabado.

## 9. Criterios de aceptación

- Todos los `Btn`, `Chip` e `IconButton` comparten el mismo acabado de vidrio y el
  mismo relieve; solo difieren en color de rol.
- No se usa `BlurView` en ningún botón (cero coste en Android).
- El texto es legible (contraste tipo AA) sobre cualquier rol y sobre el gradiente
  de fondo.
- Al pulsar, el botón se hunde (`neu.in`) de forma uniforme en todos los roles.
- `npm run typecheck`, `npm run lint` y `npm test` en verde.

## 10. Riesgos

- **Contraste:** el velo es la salvaguarda; validar en dispositivo (claro/oscuro)
  antes de cerrar.
- **Rendimiento:** vidrio simulado = sin blur por botón; sin regresión esperada.
- **Compatibilidad:** el `inset` requiere `boxShadow` con New Architecture (ya en uso).

## 11. No-objetivos (YAGNI)

- `BlurView` real en botones.
- Temas claros/oscuros conmutables.
- Animaciones de entrada/salida de botones más allá del hundido al pulsar.

## 12. Plan de implementación (por etapas, commit + OK por etapa)

1. **Etapa 1 — Tokens y componente base.** Añadir `glass` y `veil` a `theme.ts`;
   refactorizar `Btn` a la estructura de capas (vidrio tintado por rol + highlight
   + velo), manteniendo `primary/danger/ghost/soft` y `size` (`md/sm`). Verificar.
2. **Etapa 2 — `Chip` e `IconButton`.** Aplicar el mismo acabado de vidrio y
   relieve; activo/rol según la tabla. Verificar.
3. **Etapa 3 — Acción de `Snackbar`.** Unificar la píldora al mismo vidrio. Validar
   contraste en dispositivo y cerrar.
