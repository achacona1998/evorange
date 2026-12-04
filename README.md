# EvoRange

Aplicación móvil para el **seguimiento de la autonomía de bicimotos** (referencia:
TOPMAQ Evolution 2025). Registra viajes por GPS, estima los kilómetros restantes
según la carga actual y permite calibrar la autonomía con datos reales.

Desarrollada con **React Native + Expo** y almacenamiento local (**SQLite**).
Los datos son 100 % del usuario y permanecen en el dispositivo.

Sistema creado por **Achadev**.

---

## Características

- **Seguimiento de viajes**: registro de kilómetros y velocidad máxima por GPS.
- **Autonomía estimada**: km restantes con reserva de seguridad configurable.
- **Calibración**: ajuste de la autonomía a partir de las barras de batería restantes.
- **Cargas (charges)**: marcado de carga completa y reinicio del ciclo de kilometraje.
- **Historial**: listado de viajes y cargas, con edición manual de viajes.
- **Estadísticas**: promedio de km por carga, velocidad media y tendencia de autonomía.
- **Mantenimiento**: tareas por intervalo de kilometraje con aviso de vencimiento.
- **Respaldo**: exportación a CSV (viajes/cargas) y respaldo/restauración en JSON con
  validación de integridad.
- **Detección automática de viaje**: máquina de estados de bajo consumo (opcional).
- **Recordatorios**: notificación por inactividad configurable en días.
- **Diagnóstico**: pantalla para verificar que los datos se registran correctamente.

## Stack tecnológico

| Área | Tecnología |
| --- | --- |
| Framework | Expo SDK 58, React Native 0.88 |
| Lenguaje | TypeScript |
| Navegación | Expo Router (file-based routing) |
| Datos | expo-sqlite + Drizzle ORM |
| Estado remoto | TanStack Query |
| Ubicación | expo-location + expo-task-manager |
| UI | expo-blur, expo-linear-gradient, glassmorphism híbrido |
| Pruebas | Jest + jest-expo |

## Estructura del proyecto

```
evorange/
├── index.ts                 # Punto de entrada (registra la tarea de ubicación)
├── app.json                 # Configuración de Expo
├── drizzle/                 # Migraciones de la base de datos
├── Docs/                    # Documentación, planes y documentos legales
└── src/
    ├── app/                 # Rutas y pantallas (Expo Router)
    ├── data/                # Base de datos (SQLite/Drizzle), repositorios y exportación
    ├── domain/              # Lógica pura: distancia, movimiento, autonomía
    ├── platform/            # Tracking GPS, notificaciones, permisos
    ├── state/               # Consultas (TanStack Query)
    └── ui/                  # Componentes y tema visual
```

La lógica de negocio vive en `src/domain` y `src/data`; la UI solo renderiza.

## Requisitos

- Node.js y npm.
- Un dispositivo Android/iOS o un emulador/simulador.
- Un **development build** de la app (no es compatible con Expo Go, porque usa
  ubicación en segundo plano y módulos nativos).

## Puesta en marcha

```bash
npm install
npx expo run:android   # o: npx expo run:ios
```

Para el flujo de desarrollo con el servidor:

```bash
npm start
```

> Antes de publicar, reemplaza los identificadores de ejemplo `com.CAMBIAR.evorange`
> en `app.json` por los definitivos.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor de desarrollo de Expo. |
| `npm run android` | Inicia en Android. |
| `npm run ios` | Inicia en iOS. |
| `npm run lint` | Ejecuta ESLint. |
| `npm run typecheck` | Verifica los tipos con TypeScript. |
| `npm test` | Ejecuta las pruebas (Jest). |

## Privacidad

EvoRange **no envía datos a ningún servidor**. No hay cuentas ni publicidad. Toda la
información se guarda localmente en el dispositivo. La ubicación se usa solo para
calcular los kilómetros recorridos, también en segundo plano mientras hay un viaje
activo.

Consulta [Docs/PRIVACIDAD.md](Docs/PRIVACIDAD.md) para la política completa.

## Limitaciones

- **Sin soporte para web** (por diseño).
- La autonomía mostrada es una **estimación**, no un valor garantizado.
- La detección automática de viaje consume más batería (requiere ubicación siempre activa).

Ver [Docs/PENDIENTES.md](Docs/PENDIENTES.md) para el estado de lo pendiente.

## Licencia

Software propietario. Copyright © 2026 Achadev. Todos los derechos reservados.
Ver [LICENSE](LICENSE) y los avisos en [Docs/LICENCIAS-DE-TERCEROS.md](Docs/LICENCIAS-DE-TERCEROS.md).

## Changelog

Ver [CHANGELOG.md](CHANGELOG.md).
