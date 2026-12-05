import {
  BleManager,
  State,
  type Device,
  type Subscription,
} from "react-native-ble-plx";
import { PermissionsAndroid, Platform } from "react-native";
import { FrameAssembler } from "@/domain/bms/assembler";
import { buildReadFrame, REG_BASIC_INFO } from "@/domain/bms/frame";
import { parseBasicInfo, type BasicInfo } from "@/domain/bms/parse";
import { base64ToBytes, bytesToBase64 } from "./base64";

// Servicio y características del BMS JBD / Xiaoxiang.
export const JBD_SERVICE_UUID = "0000ff00-0000-1000-8000-00805f9b34fb";
export const JBD_NOTIFY_UUID = "0000ff01-0000-1000-8000-00805f9b34fb";
export const JBD_WRITE_UUID = "0000ff02-0000-1000-8000-00805f9b34fb";

export type BmsDevice = { id: string; name: string | null };
export type BmsReading = BasicInfo & { raw: string };

let manager: BleManager | null = null;
const getManager = (): BleManager => {
  if (!manager) manager = new BleManager();
  return manager;
};

const OFF_STATES = [State.PoweredOff, State.Unauthorized, State.Unsupported];

/** Espera a que el Bluetooth esté encendido; lanza un error claro si no lo está. */
const ensureBluetoothOn = async (timeoutMs = 4000): Promise<void> => {
  const m = getManager();
  const current = await m.state().catch(() => null);
  if (current === State.PoweredOn) return;
  const ok = await new Promise<boolean>((resolve) => {
    let done = false;
    const finish = (v: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sub?.remove();
      resolve(v);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    const sub = m.onStateChange((s) => {
      if (s === State.PoweredOn) finish(true);
      else if (OFF_STATES.includes(s)) finish(false);
    }, true);
  });
  if (!ok)
    throw new Error(
      "El Bluetooth está apagado o no disponible. Actívalo para leer la batería.",
    );
};

/** Traduce los errores típicos de BLE a mensajes claros para el usuario. */
export const describeBleError = (e: unknown): string => {
  const msg = e instanceof Error ? e.message : String(e);
  if (/powered off|not powered|bluetooth.*(off|disabled)/i.test(msg))
    return "El Bluetooth está apagado. Actívalo para leer la batería.";
  if (/permission|not authorized|unauthorized/i.test(msg))
    return "Sin permiso de Bluetooth. Concédelo en los ajustes del sistema.";
  if (/timed? ?out|does not exist|not found|cancel|connect/i.test(msg))
    return "No se pudo conectar con la batería. Acércate y vuelve a intentarlo.";
  if (/disconnect/i.test(msg))
    return "La conexión con la batería se interrumpió. Vuelve a intentarlo.";
  return msg;
};

/** Pide los permisos BLE necesarios (Android 12+ usa «Dispositivos cercanos»). */
export const requestBlePermissions = async (): Promise<boolean> => {
  if (Platform.OS !== "android") return true;
  const perms =
    Number(Platform.Version) >= 31
      ? [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const result = await PermissionsAndroid.requestMultiple(perms);
  return Object.values(result).every(
    (v) => v === PermissionsAndroid.RESULTS.GRANTED,
  );
};

/** Escanea dispositivos que anuncian el servicio del BMS durante `timeoutMs`. */
export const scanDevices = async (
  onFound: (d: BmsDevice) => void,
  timeoutMs = 12000,
): Promise<BmsDevice[]> => {
  await ensureBluetoothOn();
  return new Promise((resolve) => {
    const m = getManager();
    const found = new Map<string, BmsDevice>();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      m.stopDeviceScan();
      resolve([...found.values()]);
    };
    m.startDeviceScan([JBD_SERVICE_UUID], null, (error, device) => {
      if (error) {
        finish();
        return;
      }
      if (device && device.id && !found.has(device.id)) {
        const d: BmsDevice = {
          id: device.id,
          name: device.name ?? device.localName ?? null,
        };
        found.set(device.id, d);
        onFound(d);
      }
    });
    setTimeout(finish, timeoutMs);
  });
};

export const stopScan = (): void => {
  getManager().stopDeviceScan();
};

/**
 * Conecta, lee una vez el registro 0x03 y desconecta. El JBD solo admite un
 * cliente BLE a la vez, por eso nunca se mantiene la conexión abierta.
 */
export const readBasicInfo = async (
  deviceId: string,
  timeoutMs = 10000,
): Promise<BmsReading> => {
  await ensureBluetoothOn();
  const m = getManager();
  const device: Device = await m.connectToDevice(deviceId, {
    timeout: timeoutMs,
  });
  try {
    await device.discoverAllServicesAndCharacteristics();
    const assembler = new FrameAssembler();

    return await new Promise<BmsReading>((resolve, reject) => {
      let settled = false;
      let sub: Subscription | null = null;
      let timer: ReturnType<typeof setTimeout>;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        sub?.remove();
        fn();
      };

      timer = setTimeout(
        () => finish(() => reject(new Error("El BMS no respondió a tiempo"))),
        timeoutMs,
      );

      sub = device.monitorCharacteristicForService(
        JBD_SERVICE_UUID,
        JBD_NOTIFY_UUID,
        (error, characteristic) => {
          if (error) {
            finish(() => reject(error));
            return;
          }
          if (!characteristic?.value) return;
          const frameBytes = base64ToBytes(characteristic.value);
          for (const frame of assembler.push(frameBytes)) {
            const info = parseBasicInfo(frame);
            if (info) {
              finish(() =>
                resolve({
                  ...info,
                  raw: frame
                    .map((b) => b.toString(16).padStart(2, "0"))
                    .join(" "),
                }),
              );
              return;
            }
          }
        },
      );

      device
        .writeCharacteristicWithoutResponseForService(
          JBD_SERVICE_UUID,
          JBD_WRITE_UUID,
          bytesToBase64(buildReadFrame(REG_BASIC_INFO)),
        )
        .catch((e) => finish(() => reject(e)));
    });
  } finally {
    await device.cancelConnection().catch(() => undefined);
  }
};
