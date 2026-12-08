import { addBand, bandOf, parseBands } from "../speedBands";

test("bandOf agrupa en bloques de 10 km/h y satura en 50", () => {
  expect(bandOf(3)).toBe("0");
  expect(bandOf(24)).toBe("20");
  expect(bandOf(50)).toBe("50");
  expect(bandOf(120)).toBe("50");
});

test("addBand acumula km en la banda de la velocidad", () => {
  const b = addBand({}, 24, 1.5);
  expect(b).toEqual({ "20": 1.5 });
});

test("addBand ignora velocidad o km no válidos", () => {
  expect(addBand({}, null, 1)).toEqual({});
  expect(addBand({}, 20, 0)).toEqual({});
});

test("parseBands tolera texto nulo o corrupto", () => {
  expect(parseBands(null)).toEqual({});
  expect(parseBands("no-json")).toEqual({});
  expect(parseBands('{"20":2}')).toEqual({ "20": 2 });
});
