import { fireEvent, render as renderNative } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { PaymentStatusView } from "./payment-status-view";

const render = (screen: ReactElement) =>
  renderNative(
    <SafeAreaInsetsContext.Provider value={{ bottom: 34, left: 0, right: 0, top: 47 }}>
      {screen}
    </SafeAreaInsetsContext.Provider>,
  );

const hidden = { includeHiddenElements: true };

const payment = {
  amountDueCentavos: 69_700,
  classAllowance: 12,
  planName: "12 clases",
  rejectionReason: "El monto del comprobante no coincide con el plan.",
};

// Follow-up 225 §6 and the walkthrough (n.º 15): screen 11 is the centred v2
// state block, a plain Rosa profundo line icon (no disc, FIX-089) over a Lora
// 24 title, the note, the Plan's facts, and real buttons.
describe("PaymentStatusView", () => {
  it("draws the rejected state with its title in the band", async () => {
    const screen = await render(
      <PaymentStatusView
        endsOn="2026-12-01"
        onHome={jest.fn()}
        onPrimary={jest.fn()}
        payment={payment}
        state="rejected"
      />,
    );

    // Rosa Emma C11c: the band holds the title and the glyph on a white disc.
    expect(screen.getByRole("header", { name: "No pudimos confirmar tu pago" })).toHaveStyle({
      fontSize: 34,
    });
    expect(screen.getByTestId("payment-status-disc")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(screen.getByTestId("payment-status-icon-alert", hidden)).toHaveProp("stroke", "#4A4A4A");
    expect(screen.getByTestId("payment-status-facts")).toBeOnTheScreen();
    expect(screen.getByText("12 clases")).toBeOnTheScreen();
  });

  // Follow-ups 361 and 373 (C11, 11T): the woman of the logo, no hourglass nor branch.
  it("draws a payment in review with the woman of the logo behind its layer", async () => {
    const onHome = jest.fn();
    const screen = await render(
      <PaymentStatusView onHome={onHome} payment={payment} state="pending" />,
    );

    expect(screen.getByRole("header", { name: "Tu pago está en revisión" })).toBeOnTheScreen();
    expect(screen.getByTestId("review-figure", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("ground-decoration-rama", hidden)).toBeNull();
    expect(screen.queryByTestId("review-figure")).toBeNull();
    expect(screen.queryByTestId("payment-status-disc")).toBeNull();
    expect(screen.getByTestId("payment-status-facts")).toHaveStyle({ backgroundColor: "#EFE1DD" });
    expect(screen.getByText("12 clases")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  it("shows the owner's pending copy and the amount", async () => {
    const screen = await render(
      <PaymentStatusView onHome={jest.fn()} payment={payment} state="pending" />,
    );

    // Round 2 (C11): one short line and «Listo».
    expect(screen.getByText("Suele tomar unos minutos en horario de atención.")).toBeOnTheScreen();
    expect(screen.getByText("Bs 697")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Volver al inicio" })).toBeNull();
  });

  // Owner, 2026-12-23: a first Plan that starts later.
  it.each([
    [
      { open: false, opensOn: "2026-12-01" },
      ["Tu plan empieza el lun 7 dic.", "Podrás reservar desde el mar 1 dic."],
      ["Listo"],
    ],
    [
      { open: true, opensOn: "2026-11-24" },
      ["Tu plan empieza el lun 7 dic.", "Ya puedes reservar tu primera clase."],
      ["Reservar una clase", "Ir al inicio"],
    ],
    [null, ["Tu plan empieza el lun 7 dic."], ["Reservar una clase", "Ir al inicio"]],
  ])("says when she can book a Plan that starts later: %j", async (booking, lines, buttons) => {
    const screen = await render(
      <PaymentStatusView
        booking={booking}
        onHome={jest.fn()}
        onPrimary={jest.fn()}
        payment={payment}
        startsOn="2026-12-07"
        state="confirmed"
      />,
    );

    for (const line of lines) expect(screen.getByText(line)).toBeOnTheScreen();
    expect(screen.getAllByRole("button")).toHaveLength(buttons.length);
    for (const name of buttons) expect(screen.getByRole("button", { name })).toBeOnTheScreen();
  });

  it("offers booking and home once confirmed, with the end date", async () => {
    const onPrimary = jest.fn();
    const onHome = jest.fn();
    const screen = await render(
      <PaymentStatusView
        endsOn="2026-12-01"
        onHome={onHome}
        onPrimary={onPrimary}
        payment={payment}
        state="confirmed"
      />,
    );

    expect(screen.getByText("Tu plan ya está activo.")).toBeOnTheScreen();
    expect(screen.getByText("Vence: mar 1 dic")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ir al inicio" }));
    expect(onPrimary).toHaveBeenCalled();
    expect(onHome).toHaveBeenCalled();
  });

  // Tester C2: a renewal paid ahead starts after the plan she has, so it is
  // not active yet; the note says when it starts.
  it("says when a confirmed plan that starts later begins", async () => {
    const screen = await render(
      <PaymentStatusView
        endsOn="2027-02-07"
        onHome={jest.fn()}
        onPrimary={jest.fn()}
        payment={payment}
        startsOn="2027-01-09"
        state="confirmed"
      />,
    );

    expect(screen.getByText("Tu plan empieza el sáb 9 ene.")).toBeOnTheScreen();
    expect(screen.queryByText("Tu plan ya está activo.")).toBeNull();
    expect(screen.getByText("Vence: dom 7 feb")).toBeOnTheScreen();
  });

  // FIX-090 (states review Y8): a reason without its full stop still ends
  // its sentence; round 2 (C11c) drops «Sube uno nuevo…» and says «Ir al inicio».
  it("ends the staff reason with a full stop and asks nothing more", async () => {
    const screen = await render(
      <PaymentStatusView
        onHome={jest.fn()}
        payment={{ ...payment, rejectionReason: "No vimos la transferencia recibida" }}
        state="rejected"
      />,
    );

    expect(screen.getByText("No vimos la transferencia recibida.")).toBeOnTheScreen();
    expect(screen.queryByText(/Sube uno nuevo/)).toBeNull();
    expect(screen.getByRole("button", { name: "Ir al inicio" })).toBeOnTheScreen();
  });

  // C11c2: rejected without a reason, the plan's facts follow the title, no line.
  it("draws no line when the studio gave no reason", async () => {
    const screen = await render(
      <PaymentStatusView
        onHome={jest.fn()}
        payment={{ ...payment, rejectionReason: null }}
        state="rejected"
      />,
    );

    expect(screen.getByText("No pudimos confirmar tu pago")).toBeOnTheScreen();
    expect(screen.queryByText(/Sube uno nuevo/)).toBeNull();
    expect(screen.queryByTestId("payment-status-card")).toBeNull();
    expect(screen.getByText("Monto esperado")).toBeOnTheScreen();
  });

  // E15 (redesign-coverage, C11c3): while the new payment is prepared, the
  // button shows its spinner as well as «Preparando…».
  it("shows the rejected state's button busy while the new payment is prepared", async () => {
    const screen = await render(
      <PaymentStatusView
        busy
        endsOn="2026-12-01"
        onHome={jest.fn()}
        onPrimary={jest.fn()}
        payment={payment}
        state="rejected"
      />,
    );

    expect(screen.getByRole("button", { name: "Preparando…" })).toBeBusy();
  });
});
