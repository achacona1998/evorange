# Navigation Specification

## Purpose
Define la estructura de navegación y la experiencia de usuario a través del nuevo dock neumórfico inferior.

## Requirements

### Requirement: Dock Neumórfico de Navegación

La aplicación MUST incluir una barra de navegación inferior sólida con relieve neumórfico.

#### Scenario: Selección de pestaña activa
- GIVEN el dock de navegación visible
- WHEN el usuario pulsa sobre un icono (Tablero, Mapa, Stats, Ajustes)
- THEN el icono de la pestaña activa MUST mostrarse "hundido" en el dock
- AND el color del icono SHALL cambiar a cian neón

### Requirement: Pestaña de Mapa Integrada

La aplicación SHALL proporcionar una vista de mapa dedicada con estilo oscuro.

#### Scenario: Visualización de ubicación en tiempo real
- GIVEN la pestaña de Mapa activa
- WHEN el usuario se desplaza
- THEN el mapa MUST mostrar la posición actual con un marcador neón
- AND SHALL superponer un widget neumórfico con la velocidad actual
