import {
  buildReadFrame,
  jbdChecksum,
  responseLength,
  verifyResponse,
} from "../frame";
import { buildResponse } from "./helpers";

test("construye la trama de lectura del registro 0x03", () => {
  expect(buildReadFrame(0x03)).toEqual([
    0xdd, 0xa5, 0x03, 0x00, 0xff, 0xfd, 0x77,
  ]);
});

test("construye la trama de lectura del registro 0x04", () => {
  expect(buildReadFrame(0x04)).toEqual([
    0xdd, 0xa5, 0x04, 0x00, 0xff, 0xfc, 0x77,
  ]);
});

test("con datos vacíos el checksum es el complemento del registro", () => {
  expect(jbdChecksum([0x03, 0x00])).toBe(0xfffd);
});

test("acepta una respuesta válida", () => {
  const frame = buildResponse(0x03, [1, 2, 3]);
  expect(verifyResponse(frame)).toBe(true);
  expect(frame.length).toBe(responseLength(3));
});

test("rechaza un checksum corrupto", () => {
  const frame = buildResponse(0x03, [1, 2, 3]);
  frame[4] = 0xff;
  expect(verifyResponse(frame)).toBe(false);
});

test("rechaza delimitadores o longitud incorrectos", () => {
  expect(verifyResponse([0x00, 0x03, 0x00, 0x00, 0xff, 0xfd, 0x77])).toBe(
    false,
  );
  expect(verifyResponse([0xdd, 0x03, 0x00, 0x05, 0x00, 0x00, 0x77])).toBe(
    false,
  );
});
