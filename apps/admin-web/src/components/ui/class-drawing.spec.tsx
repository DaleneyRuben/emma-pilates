import { render } from "@testing-library/react";
import { ClassDrawing } from "./class-drawing";

// Follow-up 373: the web tells the ten drawings apart as the apps do.
describe("ClassDrawing", () => {
  it.each([
    ["Mat Pilates", "clase-mat"],
    ["Reformer Pilates", "clase-reformer"],
    ["Barre", "clase-barre"],
    ["Mat Prenatal", "clase-prenatal"],
    ["Pilates 60+", "clase-60"],
    ["Matinal", "clase-general-3"],
    ["Yoga", "clase-general-3"],
    ["Stretching", "clase-general-4"],
    ["Torre", "clase-general-2"],
  ])("draws «%s» with %s", (name, file) => {
    const { container } = render(<ClassDrawing classTypeName={name} />);
    const image = container.querySelector("img")!;

    expect(image).toHaveAttribute("src", `/ilustraciones/${file}.png`);
    expect(image.getAttribute("srcset")).toContain(
      `/ilustraciones/${file}@2x.png 2x`,
    );
    expect(image).toHaveAttribute("alt", "");
  });
});
