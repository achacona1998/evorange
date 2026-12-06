import { segmentKm, reliableSpeedKmh } from "../distance";
const f = (ts: number, lat: number, lon: number, acc = 5) => ({
  ts,
  lat,
  lon,
  acc,
  speed: null,
});

test("descarta puntos imprecisos", () =>
  expect(segmentKm(f(0, 0, 0), f(1000, 0, 0.001, 80))).toBe(0));
test("suma distancia válida", () =>
  expect(segmentKm(f(0, 0, 0), f(120000, 0, 0.01))).toBeGreaterThan(1));
test("ignora salto imposible", () =>
  expect(segmentKm(f(0, 0, 0), f(1000, 0, 1))).toBe(0));
test("ignora hueco largo", () =>
  expect(segmentKm(f(0, 0, 0), f(11 * 60_000, 0, 0.01))).toBe(0));
test("sin punto previo no suma", () =>
  expect(segmentKm(null, f(0, 0, 0))).toBe(0));

// Deriva en reposo: el desplazamiento (~15 m) es menor que el radio de precisión
// (acc 20 m), así que no debe sumarse por mucho que la "velocidad" implícita
// supere los 2 km/h.
test("ignora deriva en reposo dentro del radio de precisión", () =>
  expect(segmentKm(f(0, 0, 0, 20), f(10000, 0, 0.000135, 20))).toBe(0));

// Movimiento real: el desplazamiento (~60 m) supera ampliamente la precisión
// (acc 10 m) y debe sumarse.
test("suma movimiento real mayor que la precisión", () =>
  expect(segmentKm(f(0, 0, 0, 10), f(10000, 0, 0.000539, 10))).toBeGreaterThan(
    0.05,
  ));

test("velocidad nula con precisión mala", () =>
  expect(reliableSpeedKmh({ ts: 0, lat: 0, lon: 0, acc: 80, speed: 5 })).toBe(
    null,
  ));
test("velocidad nula si no viene el dato", () =>
  expect(reliableSpeedKmh({ ts: 0, lat: 0, lon: 0, acc: 10, speed: null })).toBe(
    null,
  ));
test("velocidad nula si el valor es implausible", () =>
  expect(reliableSpeedKmh({ ts: 0, lat: 0, lon: 0, acc: 10, speed: 200 })).toBe(
    null,
  ));
test("velocidad fiable en m/s convertida a km/h", () =>
  expect(reliableSpeedKmh({ ts: 0, lat: 0, lon: 0, acc: 10, speed: 5 })).toBe(18));
