import { choosePromotionImageSource, viewerImageSize } from "./promotion-image";

const source = (width: number) => ({
  url: `https://images.example.com/promotion_${width}`,
  mediaType: "image/webp",
  width,
  height: Math.round((width * 9) / 16),
});

// The API answers the sources in no promised order.
const sources = [source(960), source(1440), source(480)];

describe("choosePromotionImageSource", () => {
  it("picks the narrowest source that covers the card at the device pixel ratio", () => {
    expect(choosePromotionImageSource(sources, 361, 1)?.width).toBe(480);
    expect(choosePromotionImageSource(sources, 361, 2)?.width).toBe(960);
    expect(choosePromotionImageSource(sources, 361, 3)?.width).toBe(1440);
  });

  it("falls back to the widest source when none covers the card", () => {
    expect(choosePromotionImageSource(sources, 720, 3)?.width).toBe(1440);
  });

  it("answers undefined without sources", () => {
    expect(choosePromotionImageSource([], 361, 3)).toBeUndefined();
  });
});

describe("viewerImageSize", () => {
  it("keeps the image full width in portrait", () => {
    expect(viewerImageSize(834, 1080)).toEqual({ height: 469, width: 834 });
  });

  it("fits a landscape image in the height left over by the copy", () => {
    // 650 pt under the top row, less 110 for the copy: 540 × 16/9 = 960.
    expect(viewerImageSize(1194, 650)).toEqual({ height: 540, width: 960 });
  });

  it("stays full width before the body has been measured", () => {
    expect(viewerImageSize(1194, 0)).toEqual({ height: 672, width: 1194 });
  });
});
