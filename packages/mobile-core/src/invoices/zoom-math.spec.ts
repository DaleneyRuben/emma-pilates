import { clampShift, clampZoom, maxZoom, minZoom, zoomAround } from "./zoom-math";

// AFT-014: the PDF viewer's pinch zoom on Android, between the page's own
// size and four times it, as iOS's native zoom allows.
describe("clampZoom", () => {
  it("keeps the zoom between the page's size and four times it", () => {
    expect(minZoom).toBe(1);
    expect(maxZoom).toBe(4);
    expect(clampZoom(0.4)).toBe(1);
    expect(clampZoom(2.5)).toBe(2.5);
    expect(clampZoom(9)).toBe(4);
  });
});

describe("clampShift", () => {
  it("lets a zoomed page move only as far as its edges", () => {
    // At 2× a 400 pt wide view is 800 pt wide: 200 pt hide past each edge.
    expect(clampShift(350, 2, 400)).toBe(200);
    expect(clampShift(-350, 2, 400)).toBe(-200);
    expect(clampShift(120, 2, 400)).toBe(120);
  });

  // Final round 2, 11.5: the view is wider than the page (the tablet's
  // gutters); the page moves only until its own edge meets the view's.
  it("stops at the page's own edges when the view is wider than the page", () => {
    // A 368 pt page at 2× is 736 pt wide in a 400 pt view: 168 pt past each side.
    expect(clampShift(350, 2, 400, 368)).toBe(168);
    expect(clampShift(-350, 2, 400, 368)).toBe(-168);
    // Zoomed but still narrower than the view: it stays centred.
    expect(clampShift(50, 1.05, 400, 368)).toBe(0);
  });

  it("keeps an unzoomed page centred", () => {
    expect(clampShift(80, 1, 400)).toBe(0);
  });
});

describe("zoomAround", () => {
  it("keeps the point under the fingers where it was", () => {
    // From 1×, unmoved, pinching to 2× 100 pt right of the centre: that
    // point of the page stays 100 pt right of the centre.
    expect(zoomAround(0, 1, 100, 2)).toBe(-100);
    // From 2× moved −100, pinching back to 1× at the same point recentres.
    expect(zoomAround(-100, 2, 100, 1)).toBe(0);
  });
});
