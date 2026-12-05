import { FRAME_START, responseLength, verifyResponse } from './frame';

/**
 * Reensambla tramas RX a partir de notificaciones BLE fragmentadas por el MTU.
 * Se engancha al byte de inicio 0xDD y usa el byte de longitud en el offset 3.
 * Los bytes basura previos se descartan y un falso inicio se salta byte a byte.
 */
export class FrameAssembler {
  private buf: number[] = [];

  push(chunk: ArrayLike<number>): number[][] {
    for (let i = 0; i < chunk.length; i++) this.buf.push(chunk[i] & 0xff);

    const frames: number[][] = [];
    let scanning = true;
    while (scanning) {
      const start = this.buf.indexOf(FRAME_START);
      if (start < 0) {
        this.buf = [];
        scanning = false;
      } else if (start > 0) {
        this.buf = this.buf.slice(start);
      } else if (this.buf.length < 4) {
        scanning = false;
      } else {
        const total = responseLength(this.buf[3]);
        if (this.buf.length < total) {
          scanning = false;
        } else {
          const candidate = this.buf.slice(0, total);
          if (verifyResponse(candidate)) {
            frames.push(candidate);
            this.buf = this.buf.slice(total);
          } else {
            this.buf = this.buf.slice(1);
          }
        }
      }
    }
    return frames;
  }

  reset(): void {
    this.buf = [];
  }
}
