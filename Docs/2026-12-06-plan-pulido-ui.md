# Plan — Pulido de UI (contraste, ergonomía y limpieza)

Fecha: 2026-12-06
Estado: en ejecución
Alcance: componentes UI + vistas con formularios/listas
Base: análisis de UI del 2026-12-06

## Contexto

Tras el rediseño (héroe radial + superficies sólidas + neumorfismo) quedaron 5
puntos detectados en el análisis. Este plan los cierra por orden de impacto.

## 1. Neumorfismo legible en oscuro + feedback del primario

- `theme.ts`: subir el highlight blanco de `neu` (0.05/0.06 → ~0.10/0.12) para
  que el relieve se vea sobre fondos oscuros.
- `colors`: nuevo token `control` (#1c2736), ligeramente por encima de
  `surface`/`surfaceAlt`, para que los botones `soft`/`ghost` no se fundan con
  la tarjeta donde van posados.
- `components.tsx`: `soft` y `ghost` usan `control`; el primario añade feedback
  real de pulsación (escala 0.98 + relieve menor) en vez de solo opacidad.

Criterio: los botones se distinguen de su tarjeta y responden al tacto.

## 2. Ergonomía: scroll y teclado

- `stats.tsx`: envolver en `ScrollView` (hoy puede recortarse en pantallas bajas).
- `settings.tsx`, `maintenance.tsx`, `trip-edit.tsx`: `KeyboardAvoidingView`
  (iOS) para que el teclado no tape campos/botones.

Criterio: nada se corta; el teclado no oculta el campo activo.

## 3. Accesibilidad

- `Btn`: `accessibilityRole="button"` + `accessibilityLabel`.
- Filas de `history.tsx`: rol y etiqueta.
- `RangeGauge`: etiqueta con los km restantes.

Criterio: los lectores de pantalla anuncian los controles.

## 4. Escala tipográfica

- `theme.ts`: token `type` (hero 54, h1 40, h2 22, body 16, small 14, caption 13).
- `components.tsx` y `RangeGauge.tsx` consumen `type` en vez de números sueltos.

Criterio: jerarquía tipográfica centralizada y consistente.

## 5. Limpieza

- Eliminar `Bar` (sin uso) y sus estilos en `components.tsx`.
- `index.tsx`: quitar `catch (e: any)` → `unknown` con manejo seguro.

Criterio: sin código muerto y sin `any` implícito/explícito.

## Verificación

- `npm run typecheck` → 0.
- `npm run lint` → 0/0.
- `npx jest` → 47/47.
- Commit tras OK del usuario.

## Fuera de alcance

- No se toca lógica de dominio, datos, BMS ni notificaciones.
- No se cambian colores de marca ni el gradiente.
- No se rediseñan vistas secundarias (p. ej. héroe propio en `bms`/`permissions`).
