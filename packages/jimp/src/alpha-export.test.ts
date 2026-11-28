import { describe, expect, test } from "vitest";
import { Jimp } from "./index.js";

const RED_STAMP = 0xff000080;
const GREEN_STAMP = 0x00ff0080;

describe("alpha export delivery order", () => {
  test("BMP then TIFF keep the stamps, PNG and JPEG keep their own output", async () => {
    // The card holds the two stamps only; the backing sheet is the configured
    // background and must not be flattened into the stamps for BMP/TIFF/PNG.
    const card = Jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [RED_STAMP, GREEN_STAMP],
    });
    card.background = 0x112233ff;

    // 1. BMP goes to the legacy machine first
    const bmp = await Jimp.read(await card.getBuffer("image/bmp"));
    expect(bmp.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(bmp.getPixelColor(1, 0)).toBe(GREEN_STAMP);

    // The in-memory card must be untouched after the first export
    expect(card.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(card.getPixelColor(1, 0)).toBe(GREEN_STAMP);

    // 2. TIFF goes to the press second and reads the same stamps
    const tiff = await Jimp.read(await card.getBuffer("image/tiff"));
    expect(tiff.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(tiff.getPixelColor(1, 0)).toBe(GREEN_STAMP);

    // 3. The customer PNG preview still shows the original stamps
    const png = await Jimp.read(await card.getBuffer("image/png"));
    expect(png.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(png.getPixelColor(1, 0)).toBe(GREEN_STAMP);

    // The web JPEG is the only export flattened onto the backing sheet
    const jpeg = await Jimp.read(await card.getBuffer("image/jpeg"));
    expect(jpeg.getPixelColor(0, 0)).toBe(0x871018ff);
    expect(jpeg.getPixelColor(1, 0)).toBe(0x089018ff);

    // The in-memory card is still the original stamps after every export
    expect(card.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(card.getPixelColor(1, 0)).toBe(GREEN_STAMP);
  });

  test("an opaque reference card stays opaque in both files", async () => {
    const reference = Jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [0xff0000ff, 0x00ff00ff],
    });

    const tiff = await Jimp.read(
      await reference.getBuffer("image/tiff")
    );
    const bmp = await Jimp.read(await reference.getBuffer("image/bmp"));

    expect(tiff.getPixelColor(0, 0)).toBe(0xff0000ff);
    expect(tiff.getPixelColor(1, 0)).toBe(0x00ff00ff);
    expect(bmp.getPixelColor(0, 0)).toBe(0xff0000ff);
    expect(bmp.getPixelColor(1, 0)).toBe(0x00ff00ff);
  });

  test("a transparent stamp on a black card survives both exports", async () => {
    const card = Jimp.fromBitmap({
      width: 2,
      height: 1,
      data: [RED_STAMP, 0x00ff00ff],
    });

    const bmp = await Jimp.read(await card.getBuffer("image/bmp"));
    const tiff = await Jimp.read(await card.getBuffer("image/tiff"));

    expect(bmp.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(bmp.getPixelColor(1, 0)).toBe(0x00ff00ff);
    expect(tiff.getPixelColor(0, 0)).toBe(RED_STAMP);
    expect(tiff.getPixelColor(1, 0)).toBe(0x00ff00ff);
  });
});
