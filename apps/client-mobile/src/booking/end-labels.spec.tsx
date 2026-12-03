import { render } from "@testing-library/react-native";

import { ProfileRow } from "../profile/profile-rows";
import { SessionRow } from "./session-row";

const hour = 60 * 60 * 1_000;

// Audit row 23 (C03, C18): a row's label on the right sits in its middle,
// not at the height of its first line.
describe("labels at a row's end", () => {
  it("centres «1 lugar» in a class row", async () => {
    const startsAt = new Date(Date.now() + 26 * hour);
    const screen = await render(
      <SessionRow
        accessibilityLabel="Mat Pilates"
        onPress={jest.fn()}
        session={{
          availableSeats: 1,
          bookedCount: 11,
          capacity: 12,
          classTypeName: "Mat Pilates",
          endsAt: new Date(startsAt.getTime() + hour).toISOString(),
          startsAt: startsAt.toISOString(),
          trainerName: "Daniela Ortiz",
        }}
      />,
    );

    expect(screen.getByTestId("exception-pill")).toHaveStyle({ alignSelf: "center" });
  });

  it("centres «3 sin leer» in a Perfil row", async () => {
    const screen = await render(
      <ProfileRow icon="bell" label="Notificaciones" onPress={jest.fn()} pill value="3 sin leer" />,
    );

    expect(screen.getByTestId("profile-row-pill")).toHaveStyle({ alignSelf: "center" });
  });
});
