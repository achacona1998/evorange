# EvoRange

Aplicación móvil para el **seguimiento de la autonomía de bicimotos** (referencia:
TOPMAQ Evolution 2025). Registra viajes por GPS, estima los kilómetros restantes
según la carga actual y permite calibrar la autonomía con datos reales.

Desarrollada con **React Native + Expo** y almacenamiento local (**SQLite**).
Los datos son 100 % del usuario y permanecen en el dispositivo.

Sistema creado por **Achadev**.

---

## Características

## Stack tecnológico

| Área          | Tecnología                                             |
| ------------- | ------------------------------------------------------ |
| Framework     | Expo SDK 58, React Native 0.88                         |
| Lenguaje      | TypeScript                                             |
| Navegación    | Expo Router (file-based routing)                       |
| Datos         | expo-sqlite + Drizzle ORM                              |
| Estado remoto | TanStack Query                                         |
| Ubicación     | expo-location + expo-task-manager                      |
| UI            | expo-blur, expo-linear-gradient, glassmorphism híbrido |
| Pruebas       | Jest + jest-expo                                       |

## Estructura del proyecto

```
evorange/
├── index.ts                 # Punto de entrada (registra la tarea de ubicación)
├── app.json                 # Configuración de Expo
├── drizzle/                 # Migraciones de la base de datos
├── docs/                    # Documentación, planes, legales y landing (GitHub Pages)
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

## Puesta en marcha

```bash
npm install
npx expo run:android   # o: npx expo run:ios
```

Para el flujo de desarrollo con el servidor:

```bash
npm start
```

> El identificador de la app es `com.achadev.evorange` (definido en `app.json`).
> Debe ser único en cada tienda y **no se puede cambiar tras la primera publicación**.

## Scripts

| Comando             | Descripción                               |
| ------------------- | ----------------------------------------- |
| `npm start`         | Inicia el servidor de desarrollo de Expo. |
| `npm run android`   | Inicia en Android.                        |
| `npm run ios`       | Inicia en iOS.                            |
| `npm run lint`      | Ejecuta ESLint.                           |
| `npm run typecheck` | Verifica los tipos con TypeScript.        |
| `npm test`          | Ejecuta las pruebas (Jest).               |

## Privacidad

EvoRange **no envía datos a ningún servidor**. No hay cuentas ni publicidad. Toda la
información se guarda localmente en el dispositivo. La ubicación se usa solo para
calcular los kilómetros recorridos, también en segundo plano mientras hay un viaje
activo.

Consulta [docs/PRIVACIDAD.md](docs/PRIVACIDAD.md) para la política completa.

## Limitaciones

Ver [docs/PENDIENTES.md](docs/PENDIENTES.md) para el estado de lo pendiente.

## Licencia

Software propietario. Copyright © 2026 Achadev. Todos los derechos reservados.
Ver [LICENSE](LICENSE) y los avisos en [docs/LICENCIAS-DE-TERCEROS.md](docs/LICENCIAS-DE-TERCEROS.md).

## Changelog

Ver [CHANGELOG.md](CHANGELOG.md).
