# Delta for UI

## ADDED Requirements

### Requirement: Estética Neumórfica Pura

La interfaz MUST abandonar el efecto "glass" (translucidez) en favor de superficies sólidas con relieve neumórfico (sombras duales).

#### Scenario: Visualización de botón neumórfico elevado
- GIVEN un botón en estado de reposo
- WHEN se renderiza en la pantalla
- THEN MUST mostrar una sombra clara arriba a la izquierda y una sombra oscura abajo a la derecha
- AND el fondo del botón SHALL coincidir con el color de la superficie (`surface`)

#### Scenario: Visualización de botón neumórfico presionado
- GIVEN un botón en estado presionado
- WHEN el usuario interactúa con él
- THEN MUST mostrar sombras internas (`inset`) para simular hundimiento físico

### Requirement: Dashboard Consola Cyber-Neon

La pantalla de inicio MUST mostrar los datos de telemetría integrados en el fondo, organizados en una cuadrícula de 2x2.

#### Scenario: Visualización de datos de viaje
- GIVEN la pantalla de Inicio activa
- WHEN se muestran los datos (Duración, Distancia, etc.)
- THEN SHALL aparecer sin contenedores de tarjetas individuales
- AND MUST usar tipografía numérica tipo LCD para los valores

## MODIFIED Requirements

### Requirement: Rueda de Rango (RangeGauge)

El medidor de rango SHALL rediseñarse para mostrar un arco de luz neón y tipografía LCD gigante en el centro.
(Anteriormente: Un medidor radial con efecto glass y tipografía estándar).

#### Scenario: Actualización de autonomía en tiempo real
- GIVEN un cambio en el SOC de la batería
- WHEN el medidor se actualiza
- THEN el arco de luz neón MUST cambiar su longitud suavemente
- AND el valor central SHALL mostrarse en cian neón con fuente LCD

## REMOVED Requirements

### Requirement: Glass Surfaces

(Reason: El rediseño migra a una estética sólida y neumórfica para mejorar el contraste y la sensación de consola física).
