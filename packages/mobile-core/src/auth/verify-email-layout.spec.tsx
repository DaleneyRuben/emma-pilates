import { render, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { WideScreens } from "../ui/tablet-layout";
import { VerifyEmailScreen } from "./verify-email-screen";

const open = (verifyClientEmail: jest.Mock) =>
  render(
    <WideScreens>
      <VerifyEmailScreen
        api={{ verifyClientEmail } as never}
        onBack={jest.fn()}
        onSettled={jest.fn()}
        onVerified={jest.fn()}
        token="verification-token"
      />
    </WideScreens>,
  );

const hidden = { includeHiddenElements: true };

// Walkthrough n.º 3 and 8 (C01k, C01k2, C01k3): the title on the band, the
// line in a white card, and the buttons at the end. Audit CA-03: on a phone
// the 56 pt rosa 100 disc opens the result card; the tablet (01Tk) keeps a
// 64 pt white disc on the band.
describe("VerifyEmailScreen layout", () => {
  afterEach(() => jest.restoreAllMocks());

  it("puts the title on the band, the disc in the result card and the buttons last when it fails", async () => {
    const screen = await open(jest.fn().mockRejectedValue(new Error("offline")));

    await waitFor(() =>
      expect(screen.getByText("No pudimos verificar tu enlace")).toBeOnTheScreen(),
    );
    const band = within(screen.getByTestId("screen-header"));
    expect(band.queryByTestId("status-disc", hidden)).toBeNull();
    expect(band.getByRole("header", { name: "No pudimos verificar tu enlace" })).toBeOnTheScreen();
    const card = screen.getByTestId("status-card");
    expect(card).toHaveStyle({ alignItems: "flex-start", backgroundColor: "transparent", gap: 10 });
    const disc = within(card).getByTestId("status-disc", hidden);
    expect(disc).toHaveStyle({ backgroundColor: "#EFE1DD", height: 56 });
    expect(StyleSheet.flatten(disc.props.style)).not.toHaveProperty("boxShadow");
    const footer = within(screen.getByTestId("status-actions"));
    expect(footer.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    expect(footer.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
  });

  // iPhone test of 1.7.0: the branch is drawn over the last 92 points of a phone.
  it("ends the title and the line before the branch on a phone", async () => {
    const screen = await open(jest.fn().mockRejectedValue(new Error("offline")));

    const title = await screen.findByText("No pudimos verificar tu enlace");
    expect(title.parent).toHaveStyle({ paddingRight: 84 });
    expect(screen.getByTestId("status-card")).toHaveStyle({ paddingRight: 84 });
  });

  it("keeps only «Ir a iniciar sesión» on the footer once verified", async () => {
    const screen = await open(jest.fn().mockResolvedValue({ status: "verified" }));

    await waitFor(() => expect(screen.getByText("Correo verificado")).toBeOnTheScreen());
    const footer = within(screen.getByTestId("status-actions"));
    expect(footer.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
    expect(footer.queryByRole("button", { name: "Reintentar" })).toBeNull();
  });

  it("keeps a 64 pt white disc on the band on a tablet (01Tk)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await open(jest.fn().mockResolvedValue({ status: "verified" }));

    await waitFor(() => expect(screen.getByText("Correo verificado")).toBeOnTheScreen());
    expect(
      within(screen.getByTestId("screen-header")).getByTestId("status-disc", hidden),
    ).toHaveStyle({ backgroundColor: "#FFFDFA", height: 64, width: 64 });
  });
});
