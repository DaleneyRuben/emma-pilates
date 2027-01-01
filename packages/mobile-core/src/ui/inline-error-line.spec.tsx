import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { InlineError } from "./inline-error";

// UI audit, STA-029: the red icon stood over its sentence, more with large type.
describe("InlineError's icon", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [1, 1],
    [1.3, 1.3],
    [2, 1.3],
  ])("is centred on the first line with type at %s", async (fontScale, grows) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale, height: 844, scale: 3, width: 390 });
    const screen = await render(<InlineError>Revisa el NIT o CI.</InlineError>);

    const { lineHeight } = screen
      .getByText("Revisa el NIT o CI.")
      .props.style.find((part: { lineHeight?: number } | null) => part?.lineHeight !== undefined);
    const box = screen.getByTestId("inline-error-icon-box");
    expect(box).toHaveStyle({ justifyContent: "center", height: lineHeight * grows });
  });
});
