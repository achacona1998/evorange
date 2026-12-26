# EvoRange: Relación App vs. Código (Arquitectura Visual)

Este documento detalla cómo se mapea cada sección visual de la aplicación con los archivos correspondientes en el repositorio.

## 1. Estructura Global y Navegación
La aplicación utiliza **Expo Router** para la navegación, basada en el sistema de archivos.

| Elemento Visual | Archivo de Código | Descripción |
| :--- | :--- | :--- |
| **Punto de Entrada** | [_layout.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/_layout.tsx) | Configura el `QueryClient`, carga las fuentes (DSEG7), gestiona las migraciones de DB y define el `Stack` principal de pantallas. |
| **Dock Inferior** | [(tabs)/_layout.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/_layout.tsx) | Define el `CustomTabBar` (Dock). Aquí está el diseño de los iconos y la lógica de navegación entre las pestañas principales. |
| **Fondo Degradado** | [Background.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/ui/Background.tsx) | El gradiente oscuro que se ve detrás de todas las pantallas, que cambia de tono según la autonomía restante. |

## 2. Pantallas Principales (Pestañas)
Ubicadas en la carpeta `src/app/(tabs)`.

| Sección en la App | Archivo de Código | Elementos Clave |
| :--- | :--- | :--- |
| **Tablero (Inicio)** | [index.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/index.tsx) | Indicador circular de autonomía, selectores de marcha (1, 2, 3) y peso (Solo, 2 pers, Carga). |
| **Mapa** | [map.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/map.tsx) | Integración con mapas, visualización de posición actual y widgets digitales flotantes. |
| **Estadísticas** | [stats.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/stats.tsx) | Gráficos de barras de consumo, récords de velocidad y desglose por bandas de velocidad. |
| **Ajustes** | [settings.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/settings.tsx) | Configuración del vehículo, alertas de batería, gestión de base de datos y copias de seguridad. |

## 3. Pantallas Secundarias y Modales
Pantallas que se abren sobre el flujo principal o desde botones específicos.

| Pantalla | Archivo de Código | Propósito |
| :--- | :--- | :--- |
| **Viaje Activo** | [trip.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/trip.tsx) | Pantalla que aparece al pulsar "Iniciar Viaje". Muestra velocidad, tiempo y km en tiempo real. |
| **Onboarding** | [onboarding.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/onboarding.tsx) | Flujo de configuración inicial que se muestra la primera vez que se abre la app. |
| **Mantenimiento** | [maintenance.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/maintenance.tsx) | Lista de tareas de mantenimiento (Frenos, Neumáticos, etc.) y su estado de km. |
| **Historial** | [history.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/history.tsx) | Lista cronológica de todos los viajes y cargas registradas. |
| **BMS (Bluetooth)** | [bms.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/bms.tsx) | Escaneo y conexión con dispositivos BMS Bluetooth para lectura real de celdas. |

## 4. Componentes de Interfaz (UI)
Los bloques de construcción que dan el estilo **Dark Automotive**.

| Componente | Archivo de Código | Lo que define |
| :--- | :--- | :--- |
| **Identidad Visual** | [theme.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/ui/theme.ts) | **El núcleo del diseño**: colores (#080808, #00F0E8), tipografías (DSEG7), espaciados y efectos de brillo. |
| **Botones e Inputs** | [components.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/ui/components.tsx) | Implementación de `Btn`, `NeuInput`, `StatTile` y `Chip`. Aquí se eliminó el neumorfismo. |
| **Indicador Circular** | [RangeGauge.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/ui/RangeGauge.tsx) | El componente visual principal del Dashboard que muestra el porcentaje de batería/autonomía. |
| **Efecto Cristal** | [GlassSurface.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/ui/GlassSurface.tsx) | Contenedores con desenfoque (Blur) y bordes cian sutiles. |

## 5. Lógica de Datos y Estado
Cómo la información llega a la pantalla.

| Capa | Archivos | Función |
| :--- | :--- | :--- |
| **Base de Datos** | [schema.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/data/db/schema.ts) | Define las tablas de SQLite (Viajes, Cargas, Ajustes). |
| **Repositorios** | `src/data/repositories/` | Funciones para leer/escribir en la DB (ej. `chargeRepo.ts` para viajes). |
| **Estado (Hooks)** | [queries.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/state/queries.ts) | Define los hooks `useCharge`, `useRange`, etc., que alimentan los componentes. |
| **Motor GPS** | [engine.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/platform/tracking/engine.ts) | El "cerebro" que procesa los puntos del GPS y calcula la distancia y velocidad. |
