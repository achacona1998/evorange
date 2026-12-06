import { parseBasicInfo, toCelsius } from "../parse";
import { buildBasicPayload, buildResponse, type BasicFields } from "./helpers";

const fields: BasicFields = {
  voltageRaw: 1320,
  currentRaw: -500,
  remainingRaw: 8000,
  nominalRaw: 10000,
  cycles: 123,
  soc: 87,
  fet: 0x03,
  cellCount: 4,
  ntcTemps: [2981],
  protection: 0,
};

test("parsea los campos principales del registro 0x03", () => {
  const info = parseBasicInfo(buildResponse(0x03, buildBasicPayload(fields)));
  expect(info?.voltageMv).toBe(13200);
  expect(info?.currentMa).toBe(-5000);
  expect(info?.remainingCapacityAh).toBe(80);
  expect(info?.nominalCapacityAh).toBe(100);
  expect(info?.cycles).toBe(123);
  expect(info?.soc).toBe(87);
  expect(info?.cellCount).toBe(4);
  expect(info?.ntcCount).toBe(1);
  expect(info?.charging).toBe(true);
  expect(info?.discharging).toBe(true);
});

test("convierte la temperatura de Kelvin x10 a grados", () => {
  expect(toCelsius(2981)).toBeCloseTo(25);
  expect(
    parseBasicInfo(buildResponse(0x03, buildBasicPayload(fields)))?.tempMaxC,
  ).toBeCloseTo(25);
});

test("detecta la cola de escala rápida (centinela 0x88)", () => {
  const payload = buildBasicPayload({ ...fields, tail: [0x88, 0, 0, 0, 0, 0] });
  const info = parseBasicInfo(buildResponse(0x03, payload));
  expect(info?.currentMa).toBe(-50000);
  expect(info?.remainingCapacityAh).toBe(800);
});

test("sin sensores NTC no reporta temperatura", () => {
  const info = parseBasicInfo(
    buildResponse(0x03, buildBasicPayload({ ...fields, ntcTemps: [] })),
  );
  expect(info?.tempMaxC).toBeNull();
  expect(info?.tempMinC).toBeNull();
});

test("rechaza una trama con checksum inválido", () => {
  const frame = buildResponse(0x03, buildBasicPayload(fields));
  frame[5] = frame[5] ^ 0xff;
  expect(parseBasicInfo(frame)).toBeNull();
});

test("rechaza una respuesta con error del BMS", () => {
  expect(
    parseBasicInfo(buildResponse(0x03, buildBasicPayload(fields), 0x80)),
  ).toBeNull();
});

test("rechaza un registro distinto", () => {
  expect(
    parseBasicInfo(buildResponse(0x04, buildBasicPayload(fields))),
  ).toBeNull();
});

test("rechaza un payload demasiado corto", () => {
  expect(parseBasicInfo(buildResponse(0x03, [1, 2, 3]))).toBeNull();
});
