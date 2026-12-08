import { remainingKm, updateRange, usableRange } from "../range";
import { crossed, newlyCrossed, usedFromSoc } from "../thresholds";

test("autonomía útil con reserva", () =>
  expect(usableRange(60, 0.15)).toBeCloseTo(51));
test("km restantes nunca negativos", () =>
  expect(remainingKm(60, 0.15, 80)).toBe(0));
test("calibración 42 km con 70 % usado", () => {
  // 42 km en referencia / 0.7 = 60 km → la autonomía se mantiene en 60.
  const r = updateRange(60, 42, 0.7);
  expect(r).toBeCloseTo(60);
});
test("la medición manda cuando la batería casi se agota", () => {
  // 54 km / 0.9 = 60 km → recupera la autonomía medida, no la inicial.
  expect(updateRange(60, 54, 0.9)).toBeCloseTo(60);
});
test("la medición pesa poco si se usó poca batería", () => {
  // 30 km / 0.3 = 100 km medidos; peso 0.3 → 0.7·60 + 0.3·100 = 72.
  expect(updateRange(60, 30, 0.3)).toBeCloseTo(72);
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

test("fracción usada desde SOC", () => {
  expect(usedFromSoc(100)).toBeCloseTo(0);
  expect(usedFromSoc(40)).toBeCloseTo(0.6);
  expect(usedFromSoc(0)).toBeCloseTo(1);
});
test("SOC fuera de rango se acota", () => {
  expect(usedFromSoc(120)).toBe(0);
  expect(usedFromSoc(-10)).toBe(1);
});
test("nuevos umbrales alcanzados por SOC", () =>
  expect(newlyCrossed([], 0.72, [0.7, 0.85, 0.95])).toEqual([0.7]));
test("no repite umbral ya disparado por SOC", () =>
  expect(newlyCrossed([0.7], 0.9, [0.7, 0.85, 0.95])).toEqual([0.85]));
test("SOC que no alcanza ningún umbral", () =>
  expect(newlyCrossed([], 0.5, [0.7, 0.85, 0.95])).toEqual([]));
