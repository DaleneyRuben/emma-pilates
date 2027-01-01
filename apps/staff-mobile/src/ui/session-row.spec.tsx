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
    // hora-lista (344e) and grows with the text size, never «07:…» (MOB-074).
    expect(screen.getByTestId("class-row-time")).toHaveTextContent("07:00");
    expect(screen.getByTestId("class-row-time")).toHaveStyle(textVariants["hora-lista"]);
    expect(screen.getByTestId("class-row-time")).not.toHaveProp("numberOfLines");
    expect(screen.getByTestId("class-thumb")).toBeOnTheScreen();
    expect(screen.queryByTestId("type-bar")).toBeNull();
    expect(screen.getByText("3 de 8")).toHaveStyle({
      ...textVariants["compacto-600"],
      color: "#4A4A4A",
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

    expect(screen.getByTestId("exception-pill")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(screen.getByText("Completa")).toBeOnTheScreen();
    expect(screen.queryByText("8 de 8")).toBeNull();
  });

  // Redesign round 2 (owner Q13): given the seats, the row reads «N/M reservas»,
  // notes the places left from three, and wears «Llena» when full.
  it("reads its seats as reservations, a note when few are left, and «Llena»", async () => {
    const few = await render(
      <SessionRow
        seats={{ bookedCount: 5, capacity: 8 }}
        subtitle="Daniela Ortiz"
        time="18:00"
        title="Mat Pilates"
      />,
    );
    expect(few.getByText("5/8 reservas")).toBeOnTheScreen();
    expect(few.getByTestId("class-row-note")).toHaveTextContent("quedan 3 lugares");
    expect(few.queryByTestId("exception-pill")).toBeNull();

    const many = await render(
      <SessionRow
        seats={{ bookedCount: 4, capacity: 8 }}
        subtitle="Daniela Ortiz"
        time="08:00"
        title="Mat Pilates"
      />,
    );
    expect(many.getByText("4/8 reservas")).toBeOnTheScreen();
    expect(many.queryByTestId("class-row-note")).toBeNull();

    const full = await render(
      <SessionRow
        seats={{ availableSeats: 0, bookedCount: 8, capacity: 8 }}
        subtitle="Daniela Ortiz"
        time="09:00"
        title="Reformer Pilates"
      />,
    );
    expect(full.getByTestId("exception-pill")).toHaveTextContent("Llena");
    // R05: level with the class and the arrow, not at the top of the row.
    expect(full.getByTestId("exception-pill")).toHaveStyle({ alignSelf: "center" });
    expect(full.queryByText("8/8 reservas")).toBeNull();
    expect(full.queryByTestId("class-row-note")).toBeNull();
  });
});
