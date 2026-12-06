import {
  defaultMotion,
  hasStartedMotion,
  isStill,
  nextStillSince,
  shouldAutoStop,
} from "../motion";

test("no arranca con deriva en reposo", () => {
  expect(hasStartedMotion(0.5, 3)).toBe(false);
});
test("no arranca sin velocidad fiable ni distancia suficiente", () => {
  expect(hasStartedMotion(null, 20)).toBe(false);
});
test("arranca por velocidad sostenida", () => {
  expect(hasStartedMotion(8, 0)).toBe(true);
});
test("arranca por distancia recorrida", () => {
  expect(hasStartedMotion(1, 160)).toBe(true);
});
test("considera reposo por debajo de la velocidad de parada", () => {
  expect(isStill(1)).toBe(true);
  expect(isStill(5)).toBe(false);
});
test("mantiene el inicio de reposo y lo reinicia al moverse", () => {
  expect(nextStillSince(null, 1000, 0.5)).toBe(1000);
  expect(nextStillSince(1000, 2000, 0.5)).toBe(1000);
  expect(nextStillSince(1000, 2000, 7)).toBe(null);
});
test("auto-pare tras los minutos configurados", () => {
  expect(shouldAutoStop(0, defaultMotion.stopMinutes * 60_000)).toBe(true);
  expect(shouldAutoStop(0, 1000)).toBe(false);
});
