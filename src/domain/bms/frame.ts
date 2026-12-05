/**
 * Tramas del protocolo BLE de los BMS JBD / Xiaoxiang (y sus rebrands:
 * Jiabaida, LLT Power, Overkill Solar, Conexpro). Lógica pura, sin dependencias.
 *
 * TX (leer):  DD A5 [reg] 00 [csum_hi] [csum_lo] 77
 * RX:         DD [reg] [status] [N] [data...] [csum_hi] [csum_lo] 77
 */

export const FRAME_START = 0xdd;
export const FRAME_END = 0x77;
export const READ_MODE = 0xa5;
export const RESPONSE_OK = 0x00;

/** Umbral del registro de información básica. */
export const REG_BASIC_INFO = 0x03;
/** Voltajes por celda (u16 BE en mV). */
export const REG_CELL_VOLTAGES = 0x04;

/** Checksum JBD: complemento a dos del sumatorio de bytes. */
export const jbdChecksum = (bytes: readonly number[]): number => {
  let sum = 0;
  for (const b of bytes) sum += b & 0xff;
  return (0x10000 - (sum & 0xffff)) & 0xffff;
};

/**
 * Trama de lectura de registro. Para datos vacíos el checksum se reduce a
 * `(-reg) & 0xFFFF`, de modo que leer 0x03 da siempre `DD A5 03 00 FF FD 77`.
 */
export const buildReadFrame = (reg: number): number[] => {
  const csum = jbdChecksum([reg & 0xff, 0x00]);
  return [
    FRAME_START,
    READ_MODE,
    reg & 0xff,
    0x00,
    (csum >> 8) & 0xff,
    csum & 0xff,
    FRAME_END,
  ];
};

/** Longitud total de una trama RX a partir del byte de datos `N` (offset 3). */
export const responseLength = (n: number): number => n + 7;

/**
 * Valida una trama RX: delimitadores, longitud coherente y checksum. El checksum
 * cubre `status + N + data` (bytes 2..4+N), no el registro.
 */
export const verifyResponse = (frame: readonly number[]): boolean => {
  if (frame.length < 7) return false;
  if (frame[0] !== FRAME_START || frame[frame.length - 1] !== FRAME_END)
    return false;
  const n = frame[3];
  if (frame.length !== responseLength(n)) return false;
  const expected = jbdChecksum(frame.slice(2, 4 + n));
  return (
    frame[frame.length - 3] === ((expected >> 8) & 0xff) &&
    frame[frame.length - 2] === (expected & 0xff)
  );
};
