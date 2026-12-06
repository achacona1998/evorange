# Política de Privacidad de EvoRange

**Última actualización:** 5 de diciembre de 2026

Esta política describe cómo la aplicación **EvoRange** (en adelante, «la App»)
trata la información del usuario. EvoRange está diseñada para funcionar **sin
servidores**: toda la información permanece en el dispositivo.

## 1. Responsable

- **Titular / Responsable:** Achadev
- **Producto:** EvoRange
- **Contacto:** achacona1998@gmail.com

## 2. Qué datos trata la App

- **Ubicación (GPS):** latitud, longitud, velocidad y marca de tiempo de cada punto,
  mientras hay un viaje activo.
- **Datos de uso generados por la App:** viajes, distancias, cargas, calibraciones,
  tareas de mantenimiento y preferencias (configuración).
- **Estado de la batería (BMS):** porcentaje de carga (SOC), voltaje, corriente y
  temperatura, leídos del BMS por Bluetooth **solo si el usuario vincula su batería**.
  Estos datos se guardan localmente y no se envían a ningún servidor.
- **Datos técnicos mínimos:** los que el sistema operativo o las librerías de la App
  generan localmente para su funcionamiento.

La App **no** solicita ni trata nombre, correo electrónico, teléfono, contactos,
fotos ni datos de pago.

## 3. Finalidad

Los datos se usan **exclusivamente** para:

- Calcular los kilómetros recorridos y la autonomía estimada.
- Mostrar el historial, las estadísticas y el mantenimiento.
- Guardar las preferencias del usuario.

## 4. Almacenamiento local

Todos los datos se guardan en una **base de datos SQLite en el propio dispositivo**.
No se envían a ningún servidor del titular ni a terceros. El usuario puede
**exportar** sus datos (CSV o respaldo JSON) y **eliminarlos** desinstalando la App o
importando un respaldo vacío.

## 5. Permisos

- **Ubicación precisa:** para medir los viajes.
- **Ubicación en segundo plano:** solo si el usuario activa el seguimiento, para
  continuar contando los kilómetros mientras el viaje está en curso y la App no está
  en primer plano.
- **Notificaciones:** para los recordatorios de inactividad (opcional).
- **Bluetooth (dispositivos cercanos):** para vincular y leer el estado de la batería
  (BMS) por Bluetooth (opcional).

El usuario puede revocar estos permisos en cualquier momento desde los ajustes del
sistema operativo; algunas funciones dejarán de operar.

## 6. Ausencia de transferencias

La App **no transmite datos personales a servidores**. No hay cuentas de usuario, ni
sincronización en la nube, ni publicidad, ni rastreo con fines comerciales.

## 7. Servicios de terceros

La App se distribuye como aplicación nativa. Existen servicios de plataforma que
pueden tratar datos técnicos al descargar o actualizar la App (por ejemplo, Google
Play o App Store, y la infraestructura de Expo/EAS en el momento del build y de las
actualizaciones). Ese tratamiento se rige por las políticas de dichos proveedores y
queda fuera del control del titular.

## 8. Conservación

Los datos permanecen en el dispositivo hasta que el usuario los elimine (borrado
desde la App, importación de un respaldo que los reemplace, o desinstalación).

## 9. Derechos del usuario

El usuario tiene control total sobre sus datos y puede:

- **Acceder** a ellos desde la propia App.
- **Portarlos** mediante la exportación a CSV o JSON.
- **Suprimirlos** desinstalando la App o reemplazando los datos.

## 10. Menores

La App no está dirigida a menores y no recopila datos de forma que permita
identificarlos.

## 11. Seguridad

Los datos se almacenan localmente en el dispositivo, bajo las protecciones que
ofrezca el sistema operativo (por ejemplo, cifrado del almacenamiento). El titular no
puede acceder a ellos.

## 12. Cambios en esta política

Esta política puede actualizarse para reflejar cambios en la App o en la normativa.
La fecha de «Última actualización» indica la versión vigente.

## 13. Contacto

Para consultas sobre privacidad: achacona1998@gmail.com

> _Este documento es una base informativa y no constituye asesoría legal. Revísalo con
> un profesional antes de publicar la App en una tienda._
