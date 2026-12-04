import type { TrainerRosterBookingDto } from "@pilates/api-contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";

import { AttendanceRow } from "./roster-rows";

const booking = (classNumber: number) =>
  ({
    bookingId: `booking-${classNumber}`,
    clientName: "Lucía Fernández",
    clientPhoto: null,
    classNumber,
  }) as unknown as TrainerRosterBookingDto;

const renderRow = (classNumber: number) =>
  render(
    <AttendanceRow
      booking={booking(classNumber)}
      fetcher={jest.fn()}
      onChoose={jest.fn()}
      outcome={undefined}
    />,
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
      ),
    },
  );

// Audit SF-06 (E-I06): the class number is a plain quiet line, the choices
// are 44 pt pills in `pastilla`, and her face is 40 pt.
describe("AttendanceRow", () => {
  it("writes the class number as a quiet line, not a tag", async () => {
    const screen = await renderRow(12);

    expect(screen.queryByTestId("roster-class-number")).toBeNull();
    expect(screen.getByText("12.ª clase")).toHaveStyle({ fontSize: 13 });
  });

  it("writes «Primera clase» as a quiet line too", async () => {
    const screen = await renderRow(1);

    expect(screen.getByText("Primera clase")).toHaveStyle({
      fontFamily: "WorkSans_400Regular",
      fontSize: 13,
    });
  });

  it("draws 44 pt «Vino» / «No vino» pills with bold 12 labels and a 40 pt face", async () => {
    const screen = await renderRow(12);

    const vino = screen.getByTestId("roster-attended-booking-12");
    expect(StyleSheet.flatten(vino.props.style)).toMatchObject({
      minHeight: 44,
      paddingHorizontal: 10,
    });
    expect(screen.getByText("No vino")).toHaveStyle({
      fontFamily: "WorkSans_700Bold",
      fontSize: 12,
    });
    expect(screen.getByText("LF").parent).toHaveStyle({ height: 40, width: 40 });
  });
});
