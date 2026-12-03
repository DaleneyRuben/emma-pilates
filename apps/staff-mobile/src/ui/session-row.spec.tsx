import { render } from "@testing-library/react-native";
import { textVariants } from "@pilates/mobile-core";

import { SessionRow } from "./session-row";

// Rosa Emma: every staff list of classes draws the shared class row.
describe("Staff SessionRow", () => {
  it("puts the class's thumbnail, the start in Lora, and the places at the end", async () => {
    const screen = await render(
      <SessionRow places="3 de 8" subtitle="Centro" time="07:00" title="Reformer" />,
    );

    // Audit E30 (kit `row` with its type): the hour heads the texts in
    // titulo-lista and grows with the text size, never «07:…» (MOB-074).
    expect(screen.getByTestId("class-row-time")).toHaveTextContent("07:00");
    expect(screen.getByTestId("class-row-time")).toHaveStyle(textVariants["titulo-lista"]);
    expect(screen.getByTestId("class-row-time")).not.toHaveProp("numberOfLines");
    expect(screen.getByTestId("class-thumb")).toBeOnTheScreen();
    expect(screen.queryByTestId("type-bar")).toBeNull();
    expect(screen.getByText("3 de 8")).toHaveStyle({
      ...textVariants["compacto-600"],
      color: "#93615D",
    });
    expect(screen.queryByTestId("exception-pill")).toBeNull();
  });

  it("draws only an exception as a pill, in place of the places", async () => {
    const screen = await render(
      <SessionRow
        exception="Completa"
        places="8 de 8"
        subtitle="Centro"
        time="07:00"
        title="Mat"
      />,
    );

    expect(screen.getByTestId("exception-pill")).toHaveStyle({ backgroundColor: "#FFFBFB" });
    expect(screen.getByText("Completa")).toBeOnTheScreen();
    expect(screen.queryByText("8 de 8")).toBeNull();
  });
});
