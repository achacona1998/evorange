import {
  defaultMotion,
  hasStartedMotion,
  isStill,
  nextMotionStreak,
  nextStillSince,
  shouldAutoStop,
  shouldPromptMotion,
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
test("la racha sube con movimiento y baja con reposo", () => {
  expect(nextMotionStreak(0, true)).toBe(1);
  expect(nextMotionStreak(1, true)).toBe(2);
  expect(nextMotionStreak(2, false)).toBe(0);
});
test("no avisa con racha menor a 2", () => {
  expect(shouldPromptMotion(0)).toBe(false);
  expect(shouldPromptMotion(1)).toBe(false);
});
test("avisa con racha de 2 o más (movimiento sostenido)", () => {
  expect(shouldPromptMotion(2)).toBe(true);
  expect(shouldPromptMotion(3)).toBe(true);
});
