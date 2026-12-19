import type { TrainerRosterBookingDto } from "@pilates/api-contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";

import { AttendanceRow, ComingRow } from "./roster-rows";

const booking = (classNumber: number, arrived?: boolean) =>
  ({
    bookingId: `booking-${classNumber}`,
    clientName: "Lucía Fernández",
    clientPhoto: null,
    classNumber,
    ...(arrived === undefined ? {} : { arrived }),
  }) as unknown as TrainerRosterBookingDto;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

const renderRow = (classNumber: number, arrived?: boolean) =>
  render(
    <AttendanceRow
      booking={booking(classNumber, arrived)}
      fetcher={jest.fn()}
      onChoose={jest.fn()}
      outcome={undefined}
    />,
    { wrapper },
  );

// Audit SF-06 (E-I06): the class number is a plain quiet line, the choices
// are 44 pt pills in `pastilla`, and her face is 40 pt.
describe("AttendanceRow", () => {
  it("writes the class number as a quiet line, not a tag", async () => {
    const screen = await renderRow(12);

    expect(screen.queryByTestId("roster-class-number")).toBeNull();
    expect(screen.getByText("12.ª clase")).toHaveStyle({ fontSize: 14 });
  });

  it("writes «Primera clase» as a quiet line too", async () => {
    const screen = await renderRow(1);

    expect(screen.getByText("Primera clase")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
  });

  it("draws 44 pt «Asistió» / «Faltó» pills with bold 12 labels and a 40 pt face", async () => {
    const screen = await renderRow(12);

    const attended = screen.getByTestId("roster-attended-booking-12");
    expect(StyleSheet.flatten(attended.props.style)).toMatchObject({
      minHeight: 44,
      paddingHorizontal: 10,
    });
    expect(screen.getByTestId("roster-no_show-booking-12")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Lucía Fernández: Asistió" })).toBeOnTheScreen();
    expect(screen.getByText("Faltó")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 12,
    });
    expect(screen.getByText("LF").parent).toHaveStyle({ height: 40, width: 40 });
  });

  // Redesign E-I16: a Client the front desk saw arrive says so on her line.
  it("adds «llegó a recepción» to the line of a Client who arrived", async () => {
    const screen = await renderRow(12, true);

    expect(screen.getByText("12.ª clase · llegó a recepción")).toBeOnTheScreen();
  });

  it("adds «llegó a recepción» after «Primera clase» too", async () => {
    const screen = await renderRow(1, true);

    expect(screen.getByText("Primera clase · llegó a recepción")).toBeOnTheScreen();
  });
});

// Redesign E-I05: a first class reads just «Primera clase», with the «Nueva» tag.
describe("ComingRow", () => {
  it("writes «Primera clase» with no advice for a first class", async () => {
    const screen = await render(<ComingRow booking={booking(1)} fetcher={jest.fn()} />, {
      wrapper,
    });

    expect(screen.getByText("Primera clase")).toBeOnTheScreen();
    expect(screen.queryByText(/explícale/)).toBeNull();
    expect(screen.getByText("Nueva")).toBeOnTheScreen();
  });
});
