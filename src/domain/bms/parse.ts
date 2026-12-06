import { REG_BASIC_INFO, RESPONSE_OK, verifyResponse } from "./frame";

/** Campos de interés para EvoRange extraídos de la respuesta del registro 0x03. */
export type BasicInfo = {
  voltageMv: number;
  currentMa: number;
  remainingCapacityAh: number;
  nominalCapacityAh: number;
  cycles: number;
  soc: number;
  cellCount: number;
  ntcCount: number;
  tempMaxC: number | null;
  tempMinC: number | null;
  protection: number;
  charging: boolean;
  discharging: boolean;
};

const u16 = (b: readonly number[], i: number): number =>
  ((b[i] & 0xff) << 8) | (b[i + 1] & 0xff);
const i16 = (b: readonly number[], i: number): number => {
  const v = u16(b, i);
  return v >= 0x8000 ? v - 0x10000 : v;
};

/** Temperatura NTC: Kelvin × 10 → °C. */
export const toCelsius = (rawKelvinX10: number): number =>
  (rawKelvinX10 - 2731) / 10;

/**
 * Parsea la respuesta del registro 0x03. Devuelve `null` si la trama no es válida,
 * no es del registro 0x03, el BMS respondió con error, o el payload es demasiado corto.
 */
export const parseBasicInfo = (frame: readonly number[]): BasicInfo | null => {
  if (!verifyResponse(frame)) return null;
  if (frame[1] !== REG_BASIC_INFO || frame[2] !== RESPONSE_OK) return null;

  const n = frame[3];
  const p = frame.slice(4, 4 + n);
  if (p.length < 23) return null;

  const ntcCount = p[22];
  // Firmwares nuevos añaden una cola tras los NTC; si el centinela es 0x88,
  // la escala de corriente/capacidad pasa de /100 a /10.
  const tail = 23 + 2 * ntcCount;
  const fast = p.length > tail && p[tail] === 0x88;
  const div = fast ? 10 : 100;

  let tempMaxC: number | null = null;
  let tempMinC: number | null = null;
  for (let i = 0; i < ntcCount; i++) {
    const c = toCelsius(u16(p, 23 + 2 * i));
    tempMaxC = tempMaxC === null ? c : Math.max(tempMaxC, c);
    tempMinC = tempMinC === null ? c : Math.min(tempMinC, c);
  }

  const fet = p[20];
  return {
    voltageMv: u16(p, 0) * 10,
    currentMa: Math.round((i16(p, 2) / div) * 1000),
    remainingCapacityAh: u16(p, 4) / div,
    nominalCapacityAh: u16(p, 6) / div,
    cycles: u16(p, 8),
    soc: p[19],
    cellCount: p[21],
    ntcCount,
    tempMaxC,
    tempMinC,
    protection: u16(p, 16),
    charging: (fet & 0x01) !== 0,
    discharging: (fet & 0x02) !== 0,
  };
};
