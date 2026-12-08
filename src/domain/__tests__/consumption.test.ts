import {
  DEFAULT_STATE,
  bandKey,
  consumptionRatio,
  correctedRange,
  nextCorrections,
  rangeAt,
  remainingAt,
  resolveParams,
  usableAt,
} from "../consumption";

const REF = { speedKmh: 25, weightKg: 75 };

test("en las condiciones de referencia la autonomía no cambia", () => {
  expect(rangeAt(DEFAULT_STATE, REF, 60)).toBeCloseTo(60);
});

test("el ratio en la referencia es 1", () => {
  expect(consumptionRatio(DEFAULT_STATE, REF)).toBeCloseTo(1);
});

test("más peso reduce la autonomía", () => {
  expect(
    rangeAt(DEFAULT_STATE, { speedKmh: 25, weightKg: 150 }, 60),
  ).toBeCloseTo(60 / 1.4);
});

test("menos velocidad aumenta la autonomía", () => {
  const r = rangeAt(DEFAULT_STATE, { speedKmh: 15, weightKg: 75 }, 60);
  expect(r).toBeCloseTo(60 / 0.808);
});

test("el ratio nunca baja de 0.1", () => {
  const p = { ...DEFAULT_STATE, beta: 2, gamma: 2 };
  expect(consumptionRatio(p, { speedKmh: 0, weightKg: 0 })).toBe(0.1);
});

test("usable y remaining aplican la reserva", () => {
  expect(usableAt(DEFAULT_STATE, REF, 60, 0.15)).toBeCloseTo(51);
  expect(remainingAt(DEFAULT_STATE, REF, 60, 0.15, 80)).toBe(0);
  expect(remainingAt(DEFAULT_STATE, REF, 60, 0.15, 20)).toBeCloseTo(31);
});

test("bandKey agrupa por bandas de 10 km/h y 25 kg", () => {
  expect(bandKey({ speedKmh: 24, weightKg: 74 })).toBe("v20_m75");
});

test("correctedRange aplica el factor de la banda", () => {
  const state = { ...DEFAULT_STATE, corrections: { v30_m75: 0.5 } };
  expect(correctedRange(state, REF, 60)).toBeCloseTo(30);
});

test("nextCorrections actualiza la banda con EMA (alpha 0.5)", () => {
  const out = nextCorrections(
    DEFAULT_STATE,
    60,
    { c: REF, rangeObserved: 30 },
    0.5,
  );
  expect(out.v30_m75).toBeCloseTo(0.75);
});

test("nextCorrections ignora muestras no positivas", () => {
  expect(
    nextCorrections(DEFAULT_STATE, 60, { c: REF, rangeObserved: 0 }),
  ).toEqual({});
});

test("resolveParams usa beta por defecto sin spec de velocidad", () => {
  expect(resolveParams(0, REF).beta).toBeCloseTo(DEFAULT_STATE.beta);
});

test("resolveParams acota beta con la velocidad máxima del vehículo", () => {
  expect(resolveParams(60, REF).beta).toBeGreaterThan(DEFAULT_STATE.beta);
  expect(resolveParams(100000, REF).beta).toBeLessThanOrEqual(0.45);
});
