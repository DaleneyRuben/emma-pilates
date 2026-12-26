import { readFileSync } from "node:fs";
import { join } from "node:path";
import { narrowViewportQuery } from "./use-media-query";

// W16: the styles and the code change to the phone's design together, also
// on the largest tablets held upright.
describe("the phone's design", () => {
  const upright = "(pointer: coarse) and (orientation: portrait)";

  it("reaches a touch tablet held upright in the code and in the styles", () => {
    expect(narrowViewportQuery).toBe(`(max-width: 1023.98px), ${upright}`);
    const css = readFileSync(
      join(process.cwd(), "src", "index.css"),
      "utf8",
    ).replace(/\s+/g, " ");
    expect(css).toContain(
      `@custom-variant max-md { @media (width < 1024px) or (${upright})`,
    );
    expect(css).toContain(
      `@custom-variant md { @media (width >= 1024px) and (not (${upright}))`,
    );
  });
});
