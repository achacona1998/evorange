# Changelog

Todos los cambios notables de **EvoRange** se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y este proyecto se adhiere al [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [1.0.0] - 2026-12-04

Primera versión. Sistema creado por Achadev.

### Añadido

- Seguimiento de viajes mediante GPS con registro de kilómetros y velocidad máxima.
- Cálculo de autonomía estimada y reserva de seguridad configurable.
- Calibración de autonomía a partir de las barras de batería restantes.
- Cargas (charges): marcado de «carga completa» y reinicio del ciclo de kilometraje.
- Historial de viajes y cargas, con edición manual de viajes.
- Estadísticas: promedio de km por carga, velocidad media y tendencia de autonomía estimada.
- Mantenimiento por kilometraje: tareas con intervalos y seguimiento de vencimientos.
- Exportación a CSV (viajes y cargas) y respaldo/restauración en JSON con validación de integridad.
- Detección automática de viaje mediante máquina de estados de bajo consumo.
- Notificaciones de recordatorio por inactividad.
- Gestión de permisos de ubicación (incluye ubicación en segundo plano) y guía de batería.
- Pantalla de diagnóstico para verificar el registro de datos.
- Diseño visual glassmorphism híbrido con gradientes sutiles, loaders y skeletons.
- Pruebas unitarias del dominio (distancia, movimiento y autonomía) con Jest.

### Notas

- Aplicación para Android e iOS. **No tiene soporte para web.**
- Requiere un _development build_ (no es compatible con Expo Go).
- La autonomía mostrada es una **estimación** y no un valor garantizado.
