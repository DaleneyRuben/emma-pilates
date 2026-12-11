import type { ClientEvaluationDto } from "@pilates/api-contracts";
import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { textVariants } from "@pilates/mobile-core";

import { NextEvaluationCard } from "./next-evaluation-card";
import { boliviaInstant, civilDateIn, upcomingEvaluation } from "./evaluation-test-support";

const hidden = { includeHiddenElements: true };
const included = upcomingEvaluation("evaluation-1", boliviaInstant(civilDateIn(4), "09:45"));

function draw(evaluation: unknown, secondary = false, cancelWindow: string | null = "2 h 30") {
  return render(
    <NextEvaluationCard
      cancelWindow={cancelWindow}
      evaluation={evaluation as ClientEvaluationDto}
      moving={false}
      onAttachReceipt={jest.fn()}
      onCancel={jest.fn()}
      onMove={jest.fn()}
      secondary={secondary}
      uploading={false}
    />,
  );
}

// BG-1: the window is the studio's Cancellation Window, read from its rules.
describe("NextEvaluationCard window line", () => {
  it("says the studio's window under an open appointment", async () => {
    const screen = await draw(included);

    expect(screen.getByText("Puedes cancelarla hasta 2 h 30 antes.")).toBeOnTheScreen();
  });

  it("leaves the line out while the studio's window is unknown", async () => {
    const screen = await draw(included, false, null);

    expect(screen.queryByText(/^Puedes cancelarla/)).toBeNull();
    expect(screen.queryByTestId("next-evaluation-line")).toBeNull();
  });
});

// Audit CF-10 (C15, 15T, lote 5 «Tarjeta de la cita»): the lead on a label,
// then the hour large with the short day beside it, and a 14 pt person line.
describe("NextEvaluationCard appointment", () => {
  it("draws the hero's lead on a white label and the hour before the day", async () => {
    const screen = await draw(included);

    const block = within(screen.getByTestId("next-evaluation"));
    expect(screen.getByTestId("evaluation-lead")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#FFFBFB",
    });
    expect(block.getByText("Tu cita · en 4 días")).toHaveStyle(textVariants.pastilla);
    expect(block.getByText("09:45")).toHaveStyle({
      fontFamily: textVariants["hora-grande"].fontFamily,
      fontSize: 48,
    });
    expect(block.getByText(/^[A-ZÁÉ][a-zé]{2} \d+ [a-z]{3}$/)).toHaveStyle({
      fontFamily: textVariants["titulo-lista"].fontFamily,
      fontSize: 18,
    });
    expect(block.getByText("Gabriela Rojas · Centro · 45 min")).toHaveStyle({ fontSize: 14 });
  });

  it("outlines the later appointment's lead and draws its hour at 34 pt", async () => {
    const screen = await draw(included, true);

    expect(screen.getByTestId("evaluation-lead")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#CDA697",
    });
    expect(within(screen.getByTestId("next-evaluation")).getByText("09:45")).toHaveStyle({
      fontSize: 34,
    });
  });
});

// Audit CF-11 (C15, 15T): the hero carries the white side figure top right;
// the later appointment's white card has none.
describe("NextEvaluationCard figure", () => {
  it("draws the side figure on the hero only", async () => {
    const hero = await draw(included);

    expect(hero.getByTestId("next-evaluation-figure", hidden)).toHaveStyle({
      opacity: 0.9,
      position: "absolute",
      right: -22,
      top: 8,
      width: 116,
    });
    expect(hero.getByTestId("next-evaluation")).toHaveStyle({ overflow: "hidden" });
    await hero.unmount();

    const later = await draw(included, true);
    expect(later.queryByTestId("next-evaluation-figure", hidden)).toBeNull();
  });
});

// Audit CG-01 (C13c–C13t): the hero's padding is 16/20 with 10 under its
// actions, 18 without them (C13f2), and its blocks are 6 pt apart.
describe("NextEvaluationCard hero frame", () => {
  it("tightens the hero to the board's padding and gap", async () => {
    const withActions = await draw(included);
    expect(withActions.getByTestId("next-evaluation")).toHaveStyle({
      gap: 6,
      paddingBottom: 10,
      paddingHorizontal: 20,
      paddingTop: 16,
    });
    await withActions.unmount();

    const without = await draw({ ...included, cancellable: false });
    expect(without.queryByRole("button")).toBeNull();
    expect(without.getByTestId("next-evaluation")).toHaveStyle({ paddingBottom: 18 });
  });
});

// Audit CG-02 (C13c, C13e): on the hero «Cancelar» is a white underlined link
// beside a stretching white «Cambiar fecha», and «Sube tu comprobante de
// transferencia» is the same white 44 pt button across the card.
describe("NextEvaluationCard hero actions", () => {
  const unpaid = upcomingEvaluation("evaluation-2", boliviaInstant(civilDateIn(4), "09:45"), {
    included: false,
    priceCentavos: 10_000,
    paymentId: "payment-1",
    paymentState: null,
    receiptUploadable: true,
    reschedulable: true,
  });

  it("draws Cancelar as a white link and the others as white buttons", async () => {
    const screen = await draw(unpaid);

    const cancel = screen.getByRole("button", { name: "Cancelar evaluación" });
    expect(cancel).toHaveStyle({ minHeight: 44, paddingHorizontal: 6 });
    expect(StyleSheet.flatten(cancel.props.style).flex).toBeUndefined();
    expect(StyleSheet.flatten(cancel.props.style).backgroundColor).toBeUndefined();
    expect(within(cancel).getByText("Cancelar")).toHaveStyle({
      ...textVariants.enlace,
      color: "#FFFBFB",
    });

    expect(screen.getByRole("button", { name: "Cambiar fecha" })).toHaveStyle({
      backgroundColor: "#FFFBFB",
      flex: 1,
      paddingHorizontal: 14,
    });
    expect(screen.getByTestId("evaluation-action-row")).toHaveStyle({ gap: 12 });

    const receipt = screen.getByRole("button", { name: "Sube tu comprobante de transferencia" });
    expect(receipt).toHaveStyle({ backgroundColor: "#FFFBFB", minHeight: 44 });
    expect(within(receipt).getByText("Sube tu comprobante de transferencia")).toHaveStyle(
      textVariants["boton-chico"],
    );
  });

  it("keeps Cancelar a link on the later appointment's white card", async () => {
    const screen = await draw(unpaid, true);

    expect(
      within(screen.getByRole("button", { name: "Cancelar evaluación" })).getByText("Cancelar"),
    ).toHaveStyle({ ...textVariants.enlace, color: "#93615D" });
  });
});

// Audit CF-15 (C15): the later appointment's buttons keep a 600 outline and
// its initials disc a 200 rule.
describe("NextEvaluationCard later appointment", () => {
  it("outlines Cambiar fecha in 600 and rules the initials disc", async () => {
    const screen = await draw(
      upcomingEvaluation("evaluation-3", boliviaInstant(civilDateIn(12), "09:00"), {
        included: false,
        priceCentavos: 10_000,
        paymentId: "payment-1",
        paymentState: "confirmed",
        reschedulable: true,
        cancellable: false,
      }),
      true,
    );

    expect(screen.getByRole("button", { name: "Cambiar fecha" })).toHaveStyle({
      borderColor: "#93615D",
      borderWidth: 1.5,
    });
    let disc = screen.getByText("GR").parent;
    while (disc && typeof disc.type !== "string") disc = disc.parent;
    expect(disc).toHaveStyle({
      backgroundColor: "#FEF6F2",
      borderColor: "#E7CCBF",
      borderWidth: 1,
    });
  });
});
