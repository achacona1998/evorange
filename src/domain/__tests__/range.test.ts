import { remainingKm, updateRange, usableRange } from "../range";
import { crossed } from "../thresholds";

test("autonomía útil con reserva", () =>
  expect(usableRange(60, 0.15)).toBeCloseTo(51));
test("km restantes nunca negativos", () =>
  expect(remainingKm(60, 0.15, 80)).toBe(0));
test("calibración 42 km con 70 % usado", () => {
  const r = updateRange(60, 42, 0.7, 1);
  expect(r).toBeCloseTo(60);
});
test("muestra con menos de 20 % se descarta", () =>
  expect(updateRange(60, 5, 0.1)).toBe(60));
test("umbrales cruzados", () => expect(crossed(30, 40, 51)).toEqual([0.7]));
test("no repite umbral ya cruzado", () =>
  expect(crossed(40, 41, 51)).toEqual([]));
test("cruza varios umbrales a la vez", () =>
  expect(crossed(30, 50, 51)).toEqual([0.7, 0.85, 0.95]));
test("no marca umbral que aún no alcanza", () =>
  expect(crossed(30, 35, 51)).toEqual([]));
