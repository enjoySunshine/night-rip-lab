import { describe, expect, test } from "vitest";
import { createJimp } from "@jimp/core";
import { getTestImagePath } from "@jimp/test-utils";

import png from "@jimp/js-png";
import bmp from "./index.js";

const jimp = createJimp({ formats: [bmp, png] });

describe("BMP", () => {
  test("load BMP", async () => {
    const image = await jimp.read(getTestImagePath("windows95.bmp"));

    expect(image.getPixelColor(10, 10)).toBe(0xeff7f7ff);
    expect(image.getPixelColor(150, 80)).toBe(0x73add6ff);
    expect(image.getPixelColor(190, 200)).toBe(0xf7c300ff);
  });

  test("export BMP", async () => {
    const image = jimp.fromBitmap({
      width: 3,
      height: 3,
      data: [
        0xff0000ff, 0xff0080ff, 0xff00ffff, 0xff0080ff, 0xff00ffff, 0x8000ffff,
        0xff00ffff, 0x8000ffff, 0x0000ffff,
      ],
    });
    const buffer = await image.getBuffer("image/bmp");

    expect(buffer.toString()).toMatch(/^BM/);
  });

  test("keeps the alpha channel through a 32-bit round trip", async () => {
    const image = jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [0xff000080, 0x00ff0080],
    });

    const roundTripped = await jimp.read(
      await image.getBuffer("image/bmp")
    );

    expect(roundTripped.getPixelColor(0, 0)).toBe(0xff000080);
    expect(roundTripped.getPixelColor(1, 0)).toBe(0x00ff0080);
  });

  test("keeps every pixel and its alpha on a multi-row 32-bit round trip", async () => {
    const pixels = [
      0xff000080, 0x00ff0080,
      0x0000ff40, 0xffff00c0,
      0x112233ff, 0x44556600,
    ];
    const image = jimp.fromBitmap({ width: 2, height: 3, data: pixels });

    const roundTripped = await jimp.read(
      await image.getBuffer("image/bmp")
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
      await image.getBuffer("image/bmp")
    );

    expect(roundTripped.getPixelColor(0, 0)).toBe(0xff0000ff);
    expect(roundTripped.getPixelColor(1, 0)).toBe(0x00ff00ff);
  });

  test("encoding does not mutate the in-memory bitmap", async () => {
    const image = jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [0xff000080, 0x00ff0080],
    });

    await image.getBuffer("image/bmp");
    await image.getBuffer("image/bmp");

    // A second export must read the same pixels as the first one
    const roundTripped = await jimp.read(
      await image.getBuffer("image/bmp")
    );

    expect(image.getPixelColor(0, 0)).toBe(0xff000080);
    expect(image.getPixelColor(1, 0)).toBe(0x00ff0080);
    expect(roundTripped.getPixelColor(0, 0)).toBe(0xff000080);
    expect(roundTripped.getPixelColor(1, 0)).toBe(0x00ff0080);
  });
});
