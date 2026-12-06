import { segmentKm } from "../distance";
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
