# Proposal: EvoRange Reborn — Rediseño Neumórfico y Nuevas Funciones

## Intent
Transformar la UI de EvoRange en una consola física digital de alta tecnología, adoptando el neumorfismo puro, colores neones vibrantes y nuevas capacidades de visualización (Mapa y Estadísticas avanzadas). Se busca una experiencia visual impactante inspirada en velocímetros reales.

## Scope

### In Scope
- Actualización de `theme.ts` con sombras neumórficas y paleta Cyber-Neon.
- Refactor de componentes base (`Btn`, `Chip`, `Card`, `StatTile`) a Neumorfismo puro.
- Rediseño de la pantalla de Inicio (Dashboard) con layout 2x2 integrado.
- Implementación de nueva pestaña de Mapa (React Native Maps).
- Mejora visual de Estadísticas con gráficos neón.
- Nueva barra de navegación inferior (Dock neumórfico).

### Out of Scope
- Cambios en el motor de tracking GPS (lógica interna).
- Cambios en la integración BMS (Bluetooth).
- Soporte para modo claro (enfocado 100% en Dark/Cyber Mode).

## Approach
Se centralizará el estilo en `theme.ts` definiendo sombras `neu.out` y `neu.in`. Se sustituirán las tarjetas "glass" por superficies sólidas con relieve. El Dashboard se reorganizará para que los datos fluyan sin contenedores rígidos.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/ui/theme.ts` | Modified | Nuevos colores y constantes de sombra. |
| `src/ui/components.tsx` | Modified | Refactor de botones y tiles. |
| `src/app/(tabs)/index.tsx` | Modified | Nuevo layout de Dashboard. |
| `src/app/(tabs)/_layout.tsx` | Modified | Nueva navegación inferior. |
| `src/app/(tabs)/map.tsx` | New | Pestaña de mapa. |
| `src/app/(tabs)/stats.tsx` | Modified | Gráficos neón. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Rendimiento de sombras en Android | Medium | Usar sombras eficientes o elevaciones de RN. |
| Legibilidad de fuentes LCD | Low | Asegurar contraste alto (Cian sobre Negro). |

## Rollback Plan
Revertir cambios en `src/ui/` y `src/app/` mediante Git. El esquema de datos no se altera.

## Success Criteria
- [ ] La app muestra relieves físicos (neumorfismo) en todos los botones.
- [ ] El dashboard de inicio se asemeja a la captura de referencia.
- [ ] La pestaña de mapa es funcional y sigue el estilo oscuro.
- [ ] Navegación fluida a través del nuevo dock neumórfico.
