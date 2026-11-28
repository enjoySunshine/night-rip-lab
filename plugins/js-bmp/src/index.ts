import * as BMP from "bmp-ts";

import { scan } from "@jimp/utils";
import { Bitmap, Format } from "@jimp/types";

export type { BmpColor } from "bmp-ts";
export { BmpCompression } from "bmp-ts";

type Pretty<T> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? T[K]
    : T[K] extends object
      ? Pretty<T[K]>
      : T[K];
};

export type EncodeOptions = Pretty<
  Partial<
    Pick<
      BMP.BmpImage,
      | "palette"
      | "colors"
      | "importantColors"
      | "hr"
      | "vr"
      | "reserved1"
      | "reserved2"
    >
  >
>;

export interface DecodeBmpOptions {
  toRGBA?: boolean;
}

function encode(image: Bitmap, options: EncodeOptions = {}) {
  // Work on a copy: reordering channels in place would mutate the caller's
  // in-memory bitmap and corrupt every export that runs afterwards.
  const data = Buffer.from(image.data);

  scan(
    { bitmap: { data, width: image.width, height: image.height } },
    0,
    0,
    image.width,
    image.height,
    function (_, __, index) {
      const red = data[index + 0]!;
      const green = data[index + 1]!;
      const blue = data[index + 2]!;
      const alpha = data[index + 3]!;

      // 32-bit BGRA so the alpha channel is stored instead of being dropped
      data[index + 0] = alpha;
      data[index + 1] = blue;
      data[index + 2] = green;
      data[index + 3] = red;
    }
  );

  return BMP.encode({
    ...image,
    ...options,
    bitPP: 32,
    data,
  }).data;
}

function decode(data: Buffer, options?: DecodeBmpOptions) {
  // A negative header height marks a top-down bitmap; positive is bottom-up.
  const headerHeight = data.readInt32LE(22);
  const bottomUp = headerHeight >= 0;
  const bitPP = data.readUInt16LE(28);

  const result = BMP.decode(data, options);

  scan(
    { bitmap: result },
    0,
    0,
    result.width,
    result.height,
    function (_, __, index) {
      // const alpha = result.data[index + 0]!;
      const blue = result.data[index + 1]!;
      const green = result.data[index + 2]!;
      const red = result.data[index + 3]!;

      result.data[index + 0] = red;
      result.data[index + 1] = green;
      result.data[index + 2] = blue;
      result.data[index + 3] = 0xff;
    }
  );

  // bmp-ts always reports alpha as opaque. For 32-bit files, recover the real
  // alpha byte straight from the file (pixel data starts at the offset stored
  // in the header; rows are bottom-up unless the header height is negative).
  if (bitPP === 32) {
    const pixelOffset = data.readUInt32LE(10);

    for (let y = 0; y < result.height; y++) {
      const fileRow = bottomUp ? result.height - 1 - y : y;

      for (let x = 0; x < result.width; x++) {
        const fileIndex = pixelOffset + (fileRow * result.width + x) * 4;
        const rgbaIndex = (y * result.width + x) * 4;

        result.data[rgbaIndex + 3] = data[fileIndex + 3]!;
      }
    }
  }

  return result as Bitmap;
}

export function msBmp() {
  return {
    mime: "image/x-ms-bmp",
    hasAlpha: true,
    encode,
    decode,
  } satisfies Format<"image/x-ms-bmp">;
}

export default function bmp() {
  return {
    mime: "image/bmp",
    hasAlpha: true,
    encode,
    decode,
  } satisfies Format<"image/bmp">;
}
