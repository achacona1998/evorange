# Plan: lectura de batería real por BMS Bluetooth (JBD / Xiaoxiang)

Fecha: 2026-12-05
Estado: **propuesta — pendiente de aprobación** (no se ha escrito código)

## 1. Objetivo

Leer el estado real de la batería desde su **BMS por Bluetooth Low Energy** y usarlo
dentro de EvoRange, en lugar de (o como complemento de) el ingreso manual de barras.

Datos a leer (confirmados por el usuario):

- **SOC (%)** — porcentaje de carga real. Es el dato clave.
- **Voltaje** del pack.
- **Temperatura** y **salud** (ciclos / capacidad).

## 2. Estado actual (punto de partida)

El nivel de batería es **100 % manual** y basado en "barras", no en porcentaje:

- Tabla `charges` en [schema.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/data/db/schema.ts#L3-L11):
  `levelStartBars`, `levelEndBars` (0..4), `kmTotal`, `firedThresholds`.
- "Carga completa" en [index.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/(tabs)/index.tsx) → `markFullCharge()` reinicia el ciclo.
- Calibración en [calibrate.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/calibrate.tsx):
  el usuario elige barras → `fractionUsed = 1 - bars/4` → `updateRange()` (EMA, alpha 0.3) en
  [range.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/domain/range.ts).
- Ajustes en [settingsRepo.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/data/repositories/settingsRepo.ts)
  (tabla clave-valor → **añadir claves nuevas NO requiere migración**).
- **No hay ninguna librería Bluetooth instalada** (ver [package.json](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/package.json)).
- El proyecto usa **CNG** (no hay carpetas `android/` u `ios/`): se compila con `expo run:android` / prebuild.

## 3. Protocolo del BMS (JBD / Xiaoxiang)

JBD, Xiaoxiang, Jiabaida, LLT Power, Overkill Solar y Conexpro son **el mismo chipset** con
la misma interfaz BLE. Verificado contra una unidad real (SP04S034, firmware 2.4).

### 3.1 GATT

| Rol                | UUID                                   |
| ------------------ | -------------------------------------- |
| Servicio           | `0000ff00-0000-1000-8000-00805f9b34fb` |
| Notify (BMS → app) | `0000ff01-0000-1000-8000-00805f9b34fb` |
| Write (app → BMS)  | `0000ff02-0000-1000-8000-00805f9b34fb` |

### 3.2 Tramas

```
TX (leer):  DD A5 [reg] 00 [csum_hi] [csum_lo] 77          (7 bytes)
RX:         DD [reg] [status] [N] [data 0..N-1] [csum_hi] [csum_lo] 77
            status: 0x00 OK · 0x80/0x81 error
```

- Lectura del registro 0x03 (info básica): trama fija `DD A5 03 00 FF FD 77`.
- Checksum TX = `(0x10000 - (sum(data) + N + reg)) & 0xFFFF`, big-endian (hi, lo).
- Checksum RX igual, pero sumando el **status** (no el reg).
- La respuesta llega **fragmentada** por el MTU BLE (23 bytes); hay que **reensamblar**
  enganchándose al `0xDD` inicial y usando el byte de longitud en offset 3.

### 3.3 Registro `0x03` — payload (info básica)

| Offset | Tipo       | Campo                  | Escala / nota                                    |
| ------ | ---------- | ---------------------- | ------------------------------------------------ |
| 0      | u16 BE     | voltaje del pack       | × 0.01 V                                         |
| 2      | i16 BE     | corriente              | × 0.01 A (con signo; negativo = descarga)        |
| 4      | i16 BE     | capacidad restante     | × 0.01 Ah (si negativo, sumar 655.36)            |
| 6      | i16 BE     | capacidad nominal      | × 0.01 Ah                                        |
| 8      | u16 BE     | ciclos                 | —                                                |
| 10     | u16 BE     | fecha de fabricación   | bits 15..9 año-2000 · 8..5 mes · 4..0 día        |
| 12/14  | u16 BE ×2  | balanceo (celdas)      | 1 bit por celda                                  |
| 16     | u16 BE     | protección (bitmap)    | ver tabla del protocolo                          |
| 18     | u8         | versión de software    | nibble alto = mayor, bajo = menor                |
| **19** | **u8**     | **SOC (RSOC) %**       | **dato principal**                               |
| 20     | u8         | estado FET             | bit0 = carga ON, bit1 = descarga ON              |
| 21     | u8         | nº de celdas (N)       | —                                                |
| 22     | u8         | nº de sensores NTC (M) | —                                                |
| 23     | M × u16 BE | temperaturas NTC       | Kelvin × 10 → °C = (raw − 2731) / 10             |

- **Cola opcional** (firmwares nuevos, offset = `23 + 2*M`): byte centinela `0x88` indica que
  las escalas de corriente/capacidad pasan de `/100` a `/10`; luego palabra de alarma,
  capacidad aprendida (×0.01 Ah) y corriente de balanceo (×0.01 A). El parser debe detectarla.
- Registros complementarios útiles: `0x04` (voltajes por celda, u16 BE en mV) y `0x05`
  (versión de hardware). Solo `0x03` es imprescindible.

### 3.4 Alcance de lectura: **solo lectura**

Este plan **nunca escribe** en el BMS. No se usa el modo `0x5A` (factory mode), ni el
control de MOSFET (`0xFB`), ni el reset de capacidad (`0x0A`). Solo se envían lecturas
(`0xA5`) de `0x03`/`0x04`/`0x05`.

## 4. Transporte en React Native / Expo

No existe módulo BLE oficial de Expo. La opción recomendada es **`react-native-ble-plx`**
(MIT, mantenida, soporta iOS + Android, GATT con notificaciones):

- Es un **módulo nativo** → **no funciona en Expo Go**. Requiere build de desarrollo
  (`expo run:android`, que el proyecto ya usa) o dev-client.
- Se instalará con `npx expo install react-native-ble-plx` (autolink vía CNG).
- Alternativa evaluable: `react-native-ble-manager` (también nativa).

> Consecuencia: la app deja de poder abrirse en Expo Go. Como el proyecto ya usa
> `expo-task-manager` + ubicación en segundo plano (nativos), esto no es un cambio de
> modelo, pero conviene tenerlo presente.

## 5. Arquitectura propuesta

Respetando la regla del proyecto "lógica en dominio/datos, UI solo renderiza":

```
src/
├── domain/bms/
│   ├── frame.ts      # buildReadFrame(), checksum(), verifyFrame()  (puro)
│   ├── assembler.ts  # reensamblado de notificaciones BLE por MTU   (puro)
│   └── parse.ts      # parseBasicResponse() -> recorte de campos    (puro)
├── platform/bms/
│   ├── client.ts     # escaneo/conexión/lectura GATT con ble-plx
│   └── service.ts    # orquesta: permisos -> scan -> connect -> poll -> store -> disconnect
├── data/
│   ├── db/schema.ts     # + tabla battery_readings
│   └── repositories/bmsRepo.ts   # insertar reading / últimas lecturas / poda
├── state/queries.ts     # + useBattery(), useBmsDevices()
└── app/
    ├── (tabs)/settings.tsx  # sección BMS: activar, vincular, probar
    ├── (tabs)/index.tsx     # tarjeta de batería real (SOC/V/temp)
    └── debug.tsx            # (dev) diagnóstico BLE: escanear, conectar, volcar trama 0x03
```

- **Dominio puro y testeable primero** (frame, checksum, assembler, parse). Es donde vive
  el riesgo de corrección y donde aplica TDD.
- La capa `platform` no contiene reglas de negocio; solo I/O BLE.
- El dominio **no depende** de `react-native-ble-plx`: recibe `number[] | Uint8Array`.

## 6. Modelo de datos

### 6.1 Nueva tabla `battery_readings`

```ts
export const batteryReadings = sqliteTable('battery_readings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  at: integer('at').notNull(),          // timestamp ms
  soc: integer('soc'),                  // % (0..100), nullable
  voltageMv: integer('voltage_mv'),     // mV
  currentMa: integer('current_ma'),     // mA (con signo)
  tempC: real('temp_c'),                // °C (máx. de los NTC)
  cycles: integer('cycles'),
  cellCount: integer('cell_count'),
  source: text('source').notNull().default('bms'),
});
```

- Requiere **nueva migración drizzle**: `npx drizzle-kit generate` → `drizzle/0001_*.sql`,
  y actualizar [migrations.js](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/drizzle/migrations.js).
- **Retención**: podar lecturas antiguas (p. ej. > 90 días o limitar a N filas) para no
  inflar SQLite. (Decisión a confirmar — ver §13.)

### 6.2 Nuevos ajustes (sin migración: la tabla `settings` es clave-valor)

En [settingsRepo.ts](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/data/repositories/settingsRepo.ts):

| Clave              | Tipo             | Default | Uso                                       |
| ------------------ | ---------------- | ------- | ----------------------------------------- |
| `bmsEnabled`       | boolean          | `false` | Leer batería del BMS.                     |
| `bmsDeviceId`      | string \| null   | `null`  | Identificador del dispositivo vinculado.  |
| `bmsDeviceName`    | string \| null   | `null`  | Nombre para mostrar.                      |
| `bmsUseForRange`   | boolean          | `false` | Usar SOC real en calibración (en vez de barras). |

## 7. Permisos

### Android ([app.json](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/app.json))

- `android.permission.BLUETOOTH_SCAN` (API 31+) — con `neverForLocation` si no se usa para ubicar.
- `android.permission.BLUETOOTH_CONNECT` (API 31+).
- `android.permission.BLUETOOTH` y `BLUETOOTH_ADMIN` (API ≤ 30).
- Ya presentes: ubicación (necesaria para escanear en Android < 12).

### iOS

- `NSBluetoothAlwaysUsageDescription` (obligatorio) y `NSBluetoothPeripheralUsageDescription`.
- Texto claro: "EvoRange se conecta a tu batería por Bluetooth para leer su nivel de carga."

Los permisos BLE se piden **en tiempo de ejecución** al vincular/leer, nunca al abrir la app
(mismo criterio que la ubicación actual).

## 8. Flujo de usuario

1. **Ajustes → sección "Batería (BMS)"**: switch "Leer batería por Bluetooth".
2. **Vincular**: escaneo de dispositivos BLE cercanos → lista → seleccionar el BMS →
   guardar `bmsDeviceId`/`bmsDeviceName` → **prueba de conexión** (leer una vez el SOC).
3. **Inicio**: si hay BMS vinculado y activo, la tarjeta de batería muestra
   **SOC %, voltaje y temperatura** en lugar de (o junto a) "km restantes". Si no, cae al
   modo manual de barras de siempre.
4. **Calibrar**: si hay SOC real disponible, ofrecer usarlo → `fractionUsed = 1 − soc/100`
   (más preciso que las barras) sin cambiar el flujo de `updateRange()`.
5. **Diagnóstico (solo `__DEV__`)**: en [debug.tsx](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/src/app/debug.tsx),
   volcar la trama 0x03 cruda y los campos parseados para depurar variantes de firmware.

## 9. Integración con la autonomía

- **Sin cambios** en `range.ts` ni en el motor: el SOC real entra como una **mejor
  estimación de `fractionUsed`**.
- Beneficio: calibraciones con datos continuos (no solo 5 niveles de barras) → `rangeKm`
  converge más rápido y con menos error.
- El modo manual (barras) se mantiene como respaldo si no hay BMS.

## 10. Seguridad y límites operativos

- **Solo lectura** (ver §3.4). Ninguna escritura de configuración ni control de MOSFET.
- **Una sola conexión BLE a la vez**: el JBD solo admite un cliente. Estrategia
  *conectar → leer → desconectar* (polling), para no bloquear la app oficial del BMS.
- **No conexión permanente en segundo plano** en esta primera versión (ahorro de batería).
  Como mucho, leer al abrir la app / en pantalla activa. (Ampliación futura — §13.)

## 11. Riesgos

| Riesgo                             | Mitigación                                                        |
| ---------------------------------- | ----------------------------------------------------------------- |
| Variantes de firmware (cola, /10)  | Parser tolerante + detección del centinela `0x88`; tests variados. |
| Algunos modelos piden contraseña   | Detectar respuesta de error y mostrar mensaje; soportar `0x06` después. |
| Dependencia nativa rompe Expo Go   | Aceptado: ya se compila con `expo run:android`.                    |
| Consumo de batería por escaneo BLE | Escanear solo a demanda; leer puntualmente, no en continuo.        |
| No se puede validar sin hardware   | El dominio se prueba con Jest; la capa BLE se valida en dispositivo real. |
| Permisos "Dispositivos cercanos"   | UI explicativa antes de pedir el permiso.                          |

## 12. Fases (roadmap propuesto)

1. **Dominio + tests** (sin hardware): `frame.ts`, `checksum`, `assembler.ts`, `parse.ts`
   con datos sintéticos. TDD.
2. **Capa BLE**: instalar `react-native-ble-plx`, permisos en `app.json`, `client.ts`,
   pantalla de diagnóstico en `debug.tsx`. Probar con la batería real.
3. **Persistencia**: tabla `battery_readings` + migración + `bmsRepo.ts` + `useBattery()`.
4. **UI**: tarjeta de batería en Inicio + sección BMS en Ajustes (vincular/probar).
5. **Calibración**: opción de usar SOC real en `calibrate.tsx`.
6. **Pulido**: errores/reconexión, retención de datos, docs (PENDIENTES, PRIVACIDAD,
   LICENCIAS-DE-TERCEROS para `react-native-ble-plx`).

Cada fase termina con typecheck `0`, ESLint `0/0`, tests en verde y **commit tras tu OK**.

## 13. Decisiones pendientes (necesito tu confirmación)

1. **Historial de lecturas**: ¿guardar serie temporal en `battery_readings` (útil para
   tendencias) o solo la **última** lectura (más simple)? → afecta migración y retención.
2. **Lectura en segundo plano**: ¿basta con leer con la app abierta / durante un viaje
   activo, o quieres lectura periódica con la app cerrada? (esta última complica permisos
   y consumo).
3. **Modelo exacto del BMS**: si lo conoces (p. ej. `JBD-SP04S034-L4S-...`), ayuda a
   anticipar si pide contraseña y qué variante de firmware tiene.
4. **Umbral de notificaciones**: ¿las alertas de 70/85/95 % siguen basadas en km, o pasan a
   basarse en SOC real cuando el BMS está activo?

## 14. Fuera de alcance (esta versión)

- Escritura de parámetros, control de MOSFET, balanceo.
- Múltiples BMS simultáneos.
- Lectura continua en segundo plano con la app cerrada.
- Otros protocolos (DALY, shunt genérico).

## 15. Referencias

- JBD / Xiaoxiang / Conexpro — BLE protocol reference:
  <https://github.com/lvacek2026/conexpro-bms-bridge/blob/main/docs/PROTOCOL.md>
- Overkill Solar — BLE bluetooth protocol:
  <https://github.com/FurTrader/OverkillSolarBMS/blob/master/Comm_Protocol_Documentation/BLE%20_bluetooth_protocol.md>
- getdoover/jbd-bms-ble (diagnóstico e interop):
  <https://github.com/getdoover/jbd-bms-ble>
- syssi/esphome-jbd-bms (mapa de registros y dispositivos):
  <https://github.com/syssi/esphome-jbd-bms>
- Especificación BLE genérica (handshake / estructura de paquete):
  <https://shishir-dey.github.io/open_battery/>
