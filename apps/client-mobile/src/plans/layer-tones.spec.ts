import { layerColors, layerTones, threeTones } from "./layer-tones";

// Follow-up 373: white and cream in turn; a badge makes the layer rose, or
// sand right under a rose one.
describe("layerTones", () => {
  it("alternates white and cream", () => {
    expect(layerTones([false, false, false, false])).toEqual(["light", "cream", "light", "cream"]);
  });

  it("makes a badged Plan rose and starts again in white under it", () => {
    expect(layerTones([false, true, false, false])).toEqual(["light", "rose", "light", "cream"]);
    expect(layerTones([false, false, true, false])).toEqual(["light", "cream", "rose", "light"]);
  });

  it("makes the second of two badged Plans sand", () => {
    expect(layerTones([false, true, true, false])).toEqual(["light", "rose", "sand", "light"]);
    expect(layerTones([true, true, true])).toEqual(["rose", "sand", "rose"]);
  });

  it("never gives two layers that touch the same colour", () => {
    for (let mask = 0; mask < 64; mask += 1) {
      const tones = layerTones([0, 1, 2, 3, 4, 5].map((bit) => ((mask >> bit) & 1) === 1));
      tones.forEach((tone, place) => expect(tone).not.toBe(tones[place + 1]));
    }
  });

  it("draws «Muy pronto abrimos» and the loading screen with the middle layer rose", () => {
    expect(threeTones).toEqual(["light", "rose", "light"]);
  });

  it("uses the approved colours", () => {
    expect(layerColors).toEqual({
      cream: "#F8F0EB",
      ground: "#FAF7F2",
      light: "#FFFDFA",
      rose: ["#DABDB8", "#EAD5D0"],
      sand: ["#DCCEC1", "#EDE5DB"],
    });
  });
});
