# Design: EvoRange Reborn — Rediseño Neumórfico y Nuevas Funciones

## Technical Approach

El rediseño se centra en la transición de una estética "Glassmorphism" a una "Neumorphism" pura y sólida. Aprovecharemos las capacidades de `boxShadow` en React Native 0.88 (New Architecture) para implementar sombras duales e internas (`inset`). La arquitectura visual se centraliza en `theme.ts` y se propaga a través de componentes refactorizados.

## Architecture Decisions

### Decision: Centralización de Sombras Neumórficas

**Choice**: Definir constantes `neu.out` y `neu.in` en `theme.ts`.
**Alternatives considered**: Definir estilos locales en cada componente.
**Rationale**: Asegura consistencia en los ángulos de luz y desenfoque de las sombras en toda la aplicación.

### Decision: Eliminación de Glassmorphism

**Choice**: Sustituir `GlassSurface` por `Surface` sólida y actualizar `Btn` para que sea un bloque sólido con relieve.
**Alternatives considered**: Mantener algunos elementos translúcidos.
**Rationale**: El neumorfismo funciona mejor sobre superficies sólidas donde el color del elemento coincide casi exactamente con el fondo, permitiendo que las sombras generen la ilusión de volumen.

### Decision: Integración de Datos en Dashboard (Sin Cards)

**Choice**: Usar un layout de cuadrícula con separadores neumáticos sutiles en lugar de tarjetas individuales.
**Alternatives considered**: Seguir usando tarjetas para cada métrica.
**Rationale**: Reduce el "ruido visual" y permite que la información fluya como un panel de instrumentos real, tal como se solicita en el rediseño.

## Data Flow

No hay cambios significativos en el flujo de datos. La lógica de `useRange`, `useActiveTrip`, etc., se mantiene intacta. La UI simplemente consume estos datos y los presenta con el nuevo estilo.

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/ui/theme.ts` | Modify | Actualizar colores Cyber-Neon y definir sombras neumórficas. |
| `src/ui/components.tsx` | Modify | Refactorizar `Btn`, `StatTile`, `Chip`, `IconButton` a neumorfismo sólido. |
| `src/ui/Surface.tsx` | Modify | Ajustar superficie base para soportar el nuevo relieve. |
| `src/ui/RangeGauge.tsx` | Modify | Rediseño visual con arco neón y fuente LCD. |
| `src/app/(tabs)/index.tsx` | Modify | Nuevo layout de Dashboard integrado (2x2). |
| `src/app/(tabs)/_layout.tsx` | Modify | Implementar Custom TabBar (Dock neumórfico). |
| `src/app/(tabs)/map.tsx` | Create | Nueva pestaña de Mapa con Dark Mode. |
| `src/app/(tabs)/stats.tsx` | Modify | Gráficos con gradientes neón. |

## Interfaces / Contracts

No se introducen nuevas interfaces de dominio. Se añaden propiedades opcionales a componentes UI para controlar el estado "hundido" (pressed/active).

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | Componentes UI | Visual regression (manual) y snapshots. |
| Integration | Navegación | Verificar que el Dock cambie de estado correctamente. |
| E2E | Flujo de Mapa | Verificar renderizado del mapa en modo oscuro. |

## Migration / Rollout

No requiere migración de base de datos. Es un cambio puramente estético y de organización de rutas.

## Open Questions

- [ ] ¿Cómo afecta el rendimiento de múltiples `boxShadow` con `inset` en dispositivos Android de gama baja? (Mitigación: Monitorear FPS).
