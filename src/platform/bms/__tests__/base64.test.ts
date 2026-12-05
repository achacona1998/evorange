import { base64ToBytes, bytesToBase64 } from "../base64";

test("codifica bytes a base64 con relleno", () => {
  expect(bytesToBase64([0xdd, 0xa5, 0x03, 0x00, 0xff, 0xfd, 0x77])).toBe(
    "3aUDAP/9dw==",
  );
  expect(bytesToBase64([0x41])).toBe("QQ==");
  expect(bytesToBase64([0x41, 0x42])).toBe("QUI=");
});

test("decodifica base64 a bytes", () => {
  expect(base64ToBytes("3aUDAP/9dw==")).toEqual([
    0xdd, 0xa5, 0x03, 0x00, 0xff, 0xfd, 0x77,
  ]);
});

test("ida y vuelta es estable", () => {
  const bytes = Array.from({ length: 128 }, (_, i) => (i * 7) & 0xff);
  expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
});

test("ignora caracteres no válidos", () => {
  expect(base64ToBytes("QQ==")).toEqual([0x41]);
});
