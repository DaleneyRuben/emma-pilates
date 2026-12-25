import { layerColors, layerTones } from "./layer-tones";

// Follow-up 357: light tones by place; a badge makes the layer deep unless the
// one over it already is.
describe("layerTones", () => {
  it("repeats the three light tones", () => {
    expect(layerTones([false, false, false, false])).toEqual([
      "light1",
      "light2",
      "light3",
      "light1",
    ]);
  });

  it("makes a badged Plan deep and still counts its place", () => {
    expect(layerTones([false, true, false])).toEqual(["light1", "deep", "light3"]);
  });

  it("never puts two deep layers together", () => {
    expect(layerTones([false, true, true])).toEqual(["light1", "deep", "light3"]);
    expect(layerTones([true, true, true])).toEqual(["deep", "light2", "deep"]);
  });

  it("never gives two layers that touch the same colour", () => {
    for (let mask = 0; mask < 64; mask += 1) {
      const tones = layerTones([0, 1, 2, 3, 4, 5].map((bit) => ((mask >> bit) & 1) === 1));
      tones.forEach((tone, place) => expect(tone).not.toBe(tones[place + 1]));
    }
  });

  it("uses the approved colours", () => {
    expect(layerColors).toEqual({
      deep: "#93615D",
      ground: "#FAF7F2",
      light1: "#EFE1DD",
      light2: "#DABDB8",
      light3: "#E4D9CE",
    });
  });
});
