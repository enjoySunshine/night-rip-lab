import { expect, test, describe } from "vitest";
import { createJimp } from "@jimp/core";
import { getTestImagePath } from "@jimp/test-utils";

import tiff from "./index.js";

const jimp = createJimp({ formats: [tiff] });

describe("TIFF", () => {
  test("load TIFF", async () => {
    const image = await jimp.read(getTestImagePath("rgb.tiff"));

    expect(image.getPixelColor(10, 10)).toBe(0xa4988bff);
    expect(image.getPixelColor(220, 190)).toBe(0xe0d7ddff);
    expect(image.getPixelColor(350, 130)).toBe(0x565433ff);
  });

  test("export TIFF", async () => {
    const image = jimp.fromBitmap({
      width: 3,
      height: 3,
      data: [
        0xff0000ff, 0xff0080ff, 0xff00ffff, 0xff0080ff, 0xff00ffff, 0x8000ffff,
        0xff00ffff, 0x8000ffff, 0x0000ffff,
      ],
    });
    const buffer = await image.getBuffer("image/tiff");

    // eslint-disable-next-line no-control-regex
    expect(buffer.toString()).toMatch(/^MM\u0000*\u0000/);
  });

  test("keeps the alpha channel through a round trip", async () => {
    const image = jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [0xff000080, 0x00ff0080],
    });

    const roundTripped = await jimp.read(
      await image.getBuffer("image/tiff")
    );

    expect(roundTripped.getPixelColor(0, 0)).toBe(0xff000080);
    expect(roundTripped.getPixelColor(1, 0)).toBe(0x00ff0080);
  });

  test("keeps every pixel and its alpha on a multi-row round trip", async () => {
    const pixels = [
      0xff000080, 0x00ff0080,
      0x0000ff40, 0xffff00c0,
      0x112233ff, 0x44556600,
    ];
    const image = jimp.fromBitmap({ width: 2, height: 3, data: pixels });

    const roundTripped = await jimp.read(
      await image.getBuffer("image/tiff")
    );

    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 2; x++) {
        expect(roundTripped.getPixelColor(x, y)).toBe(pixels[y * 2 + x]);
      }
    }
  });

  test("does not flatten an opaque image into transparency", async () => {
    const image = jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [0xff0000ff, 0x00ff00ff],
    });

    const roundTripped = await jimp.read(
      await image.getBuffer("image/tiff")
    );

    expect(roundTripped.getPixelColor(0, 0)).toBe(0xff0000ff);
    expect(roundTripped.getPixelColor(1, 0)).toBe(0x00ff00ff);
  });
});
