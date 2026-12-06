import { FrameAssembler } from "../assembler";
import { buildResponse } from "./helpers";

test("reensambla una trama fragmentada por el MTU", () => {
  const frame = buildResponse(
    0x03,
    Array.from({ length: 60 }, (_, i) => i & 0xff),
  );
  const a = new FrameAssembler();
  expect(a.push(frame.slice(0, 20))).toEqual([]);
  expect(a.push(frame.slice(20, 40))).toEqual([]);
  expect(a.push(frame.slice(40))).toEqual([frame]);
});

test("separa varias tramas recibidas en un solo chunk", () => {
  const f1 = buildResponse(0x03, [1, 2, 3]);
  const f2 = buildResponse(0x04, [4, 5, 6]);
  const a = new FrameAssembler();
  expect(a.push([...f1, ...f2])).toEqual([f1, f2]);
});

test("descarta bytes basura previos al inicio", () => {
  const f = buildResponse(0x03, [1, 2, 3]);
  const a = new FrameAssembler();
  expect(a.push([0xaa, 0xbb, 0xcc, ...f])).toEqual([f]);
});

test("resiste un falso inicio (0xDD) que no es una trama", () => {
  const f = buildResponse(0x03, [1, 2, 3]);
  const a = new FrameAssembler();
  expect(a.push([0xdd, 0x01, 0x02, 0x03, ...f])).toEqual([f]);
});

test("conserva el buffer entre chunks incompletos", () => {
  const f = buildResponse(0x03, [9, 9, 9]);
  const a = new FrameAssembler();
  expect(a.push(f.slice(0, 3))).toEqual([]);
  expect(a.push(f.slice(3))).toEqual([f]);
});
