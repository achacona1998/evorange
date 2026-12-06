import { FRAME_END, FRAME_START, jbdChecksum } from "../frame";

/** Construye una trama RX válida del BMS a partir de un registro y su payload. */
export const buildResponse = (
  reg: number,
  payload: number[],
  status = 0,
): number[] => {
  const csum = jbdChecksum([status, payload.length, ...payload]);
  return [
    FRAME_START,
    reg,
    status,
    payload.length,
    ...payload,
    (csum >> 8) & 0xff,
    csum & 0xff,
    FRAME_END,
  ];
};

export const writeU16 = (buf: number[], i: number, v: number): void => {
  buf[i] = (v >> 8) & 0xff;
  buf[i + 1] = v & 0xff;
};

export const writeI16 = (buf: number[], i: number, v: number): void => {
  writeU16(buf, i, v < 0 ? v + 0x10000 : v);
};

export type BasicFields = {
  voltageRaw: number;
  currentRaw: number;
  remainingRaw: number;
  nominalRaw: number;
  cycles: number;
  soc: number;
  fet: number;
  cellCount: number;
  ntcTemps: number[];
  protection: number;
  tail?: number[];
};

/** Construye el payload del registro 0x03 (info básica) con los campos indicados. */
export const buildBasicPayload = (f: BasicFields): number[] => {
  const p = new Array<number>(23 + 2 * f.ntcTemps.length).fill(0);
  writeU16(p, 0, f.voltageRaw);
  writeI16(p, 2, f.currentRaw);
  writeU16(p, 4, f.remainingRaw);
  writeU16(p, 6, f.nominalRaw);
  writeU16(p, 8, f.cycles);
  writeU16(p, 16, f.protection);
  p[19] = f.soc;
  p[20] = f.fet;
  p[21] = f.cellCount;
  p[22] = f.ntcTemps.length;
  f.ntcTemps.forEach((t, i) => writeU16(p, 23 + 2 * i, t));
  if (f.tail) p.push(...f.tail);
  return p;
};
