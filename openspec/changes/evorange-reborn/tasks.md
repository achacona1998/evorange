# Tasks: EvoRange Reborn

## Phase 1: Foundation (Theme and Components)

- [x] 1.1 Actualizar `src/ui/theme.ts`: Definir paleta Cyber-Neon (`accent`, `accent2`, `crit`) y constantes `neu.out`, `neu.in`.
- [x] 1.2 Refactorizar `src/ui/Surface.tsx`: Aplicar `boxShadow: neu.out` y eliminar translucidez.
- [x] 1.3 Refactorizar `src/ui/components.tsx`: Actualizar `Btn` para que sea sólido con efecto de hundimiento (`neu.in`) al presionar.
- [x] 1.4 Refactorizar `src/ui/components.tsx`: Actualizar `StatTile` y `Chip` con el nuevo estilo neumórfico y colores neón.

## Phase 2: Dashboard Implementation

- [x] 2.1 Modificar `src/ui/RangeGauge.tsx`: Implementar arco de luz neón y tipografía LCD central.
- [x] 2.2 Refactorizar `src/app/(tabs)/index.tsx`: Implementar el nuevo layout de Dashboard (grid 2x2) sin `Card` individuales.
- [x] 2.3 Integrar botones de acción en Inicio con el nuevo estilo neumórfico.

## Phase 3: Navigation and Map

- [ ] 3.1 Modificar `src/app/(tabs)/_layout.tsx`: Crear Custom TabBar con relieve neumórfico e indicadores de estado activo.
- [ ] 3.2 Crear `src/app/(tabs)/map.tsx`: Implementar vista de mapa con `react-native-maps` y estilo oscuro personalizado.
- [ ] 3.3 Añadir widgets neumórficos de telemetría sobre el mapa.

## Phase 4: Stats and Settings Polish

- [ ] 4.1 Modificar `src/app/(tabs)/stats.tsx`: Actualizar gráficos para usar gradientes neón y tiles neumórficos.
- [ ] 4.2 Modificar `src/app/(tabs)/settings.tsx`: Refactorizar listas de ajustes para usar controles físicos encastrados.

## Phase 5: Verification

- [ ] 5.1 Verificar escenarios de UI: Comprobar relieve y contraste en botones (Scenario 1.1, 1.2).
- [ ] 5.2 Verificar navegación: Comprobar estado hundido en el Dock (Scenario 2.1).
- [ ] 5.3 Verificar mapa: Comprobar renderizado en modo oscuro (Scenario 2.2).
