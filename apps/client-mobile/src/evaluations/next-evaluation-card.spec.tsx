import type { ClientEvaluationDto } from "@pilates/api-contracts";
import { fireEvent, render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { textVariants } from "@pilates/mobile-core";

import { expectClosedCard } from "../block-test-support";
import { measureCard, normalType, restoreType } from "../ui/measure-card-test-support";
import { NextEvaluationCard } from "./next-evaluation-card";
import { boliviaInstant, civilDateIn, upcomingEvaluation } from "./evaluation-test-support";

const hidden = { includeHiddenElements: true };
const included = upcomingEvaluation("evaluation-1", boliviaInstant(civilDateIn(4), "09:45"));

function draw(
  evaluation: unknown,
  secondary = false,
  cancelWindow: string | null = "2 h 30",
  moving = false,
) {
  return render(
    <NextEvaluationCard
      cancelWindow={cancelWindow}
      evaluation={evaluation as ClientEvaluationDto}
      moving={moving}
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
  // 1.7.0 C13e: on the rose card the lead is a plain cacao `etiqueta` and the
  // Nutritionist's initials sit on a #EFE1DD disc in cacao.
  it("draws the hero's lead as a cacao label and the hour before the day", async () => {
    const screen = await draw(included);

    const block = within(screen.getByTestId("next-evaluation"));
    expect(block.getByText("Tu evaluación · en 4 días")).toHaveStyle({
      ...textVariants.etiqueta,
      color: "#6A4643",
    });
    expect(screen.getByTestId("evaluation-initials")).toHaveStyle({ backgroundColor: "#EFE1DD" });
    expect(block.getByText("GR")).toHaveStyle({ color: "#6A4643" });
    expect(block.getByText("09:45")).toHaveStyle({
      fontFamily: textVariants["hora-grande"].fontFamily,
      fontSize: 38,
    });
    expect(block.getByText(/^[A-ZÁÉ][a-zé]{2} \d+ [a-z]{3}$/)).toHaveStyle({
      fontFamily: textVariants["titulo-seccion"].fontFamily,
      fontSize: 20,
    });
    expect(block.getByText("Gabriela Rojas · Centro · 45 min")).toHaveStyle({ fontSize: 14 });
  });

  it("outlines the later appointment's lead and draws its hour at 34 pt", async () => {
    const screen = await draw(included, true);

    expect(screen.getByTestId("evaluation-lead")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
    });
    expect(within(screen.getByTestId("next-evaluation")).getByText("09:45")).toHaveStyle({
      fontSize: 38,
    });
  });
});

// Audit CF-11 (C15, 15T): the hero carries the cacao side figure top right;
// the later appointment's white card has none.
describe("NextEvaluationCard figure", () => {
  afterEach(restoreType);

  it("draws the side figure on the hero only", async () => {
    await normalType();
    const hero = await draw(included);
    await measureCard("next-evaluation", "Tu evaluación · en 4 días");

    const figure = hero.getByTestId("next-evaluation-figure", hidden);
    expect(figure).toHaveStyle({ position: "absolute" });
    expect(figure.children[0]).toHaveStyle({ tintColor: "#6A4643" });
    expect(hero.getByTestId("next-evaluation")).toHaveStyle({ overflow: "hidden" });
    await hero.unmount();

    const later = await draw(included, true);
    expect(later.queryByTestId("next-evaluation-figure", hidden)).toBeNull();
  });
});

// 1.7.0 (344p #3): the hero holds information only, so its padding no longer
// depends on the actions, and its blocks stay 6 pt apart.
describe("NextEvaluationCard hero frame", () => {
  it("keeps only a free one's «Cancelar ›» in the rose card", async () => {
    const withActions = await draw(included);
    const card = withActions.getByTestId("next-evaluation");
    expect(card).toHaveStyle({ gap: 6, paddingHorizontal: 20, paddingTop: 16 });
    expect(within(card).getAllByRole("button")).toHaveLength(1);
    expect(within(card).getByText("Cancelar")).toHaveStyle({ color: "#6A4643", fontSize: 14 });
    await withActions.unmount();

    const without = await draw({ ...included, cancellable: false });
    expect(without.queryByRole("button")).toBeNull();
  });
});

// 344p #3 (C13c, C13e): «Sube tu comprobante» is the solid primary under the
// card; «Cambiar evaluación · Cancelar evaluación» are centred Rosa profundo links.
describe("NextEvaluationCard hero actions", () => {
  const unpaid = upcomingEvaluation("evaluation-2", boliviaInstant(civilDateIn(4), "09:45"), {
    included: false,
    priceCentavos: 10_000,
    paymentId: "payment-1",
    paymentState: null,
    receiptUploadable: true,
    reschedulable: true,
  });

  it("draws the upload as the solid button and the others as centred links", async () => {
    const screen = await draw(unpaid);

    const cancel = screen.getByRole("button", { name: "Cancelar evaluación" });
    expect(cancel).toHaveStyle({ minHeight: 44 });
    expect(StyleSheet.flatten(cancel.props.style).backgroundColor).toBeUndefined();
    expect(within(cancel).getByText("Cancelar evaluación")).toHaveStyle({
      ...textVariants.enlace,
      color: "#93615D",
    });
    expect(
      within(screen.getByRole("button", { name: "Cambiar evaluación" })).getByText(
        "Cambiar evaluación",
      ),
    ).toHaveStyle({ color: "#93615D" });
    expect(screen.getByTestId("evaluation-action-row")).toHaveStyle({ justifyContent: "center" });

    const receipt = screen.getByRole("button", { name: "Subir comprobante" });
    expect(receipt).toHaveStyle({ backgroundColor: "#93615D" });
  });

  // 344t: the later appointment is a closed card that holds its own actions.
  it("keeps every action inside the later appointment's card", async () => {
    const screen = await draw(unpaid, true);
    const card = within(screen.getByTestId("next-evaluation"));

    expect(card.getByRole("button", { name: "Subir comprobante" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(card.getByRole("button", { name: "Cambiar evaluación" })).toHaveStyle({
      borderWidth: 1.5,
    });
    expect(
      within(card.getByRole("button", { name: "Cancelar evaluación" })).getByText(
        "Cancelar evaluación",
      ),
    ).toHaveStyle({ color: "#93615D" });
  });
});

// C15, 344t: the later appointment is a closed card with its outlined button
// inside, and its initials disc keeps a rule (audit CF-15).
describe("NextEvaluationCard later appointment", () => {
  const paidWith = (paymentState: "pending" | "rejected") =>
    upcomingEvaluation("evaluation-4", boliviaInstant(civilDateIn(12), "09:00"), {
      included: false,
      priceCentavos: 10_000,
      paymentId: "payment-1",
      paymentState,
      receiptUploadable: paymentState === "rejected",
      reschedulable: true,
    });

  it("offers Cambiar evaluación and rules the initials disc", async () => {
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

    const card = screen.getByTestId("next-evaluation");
    expectClosedCard(card);
    expect(card).toHaveStyle({ gap: 6, paddingVertical: 14 });
    expect(within(card).getByRole("button", { name: "Cambiar evaluación" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#4A4A4A",
      minHeight: 44,
    });
    expect(within(card).queryByTestId("next-evaluation-line")).toBeNull();
    let disc = screen.getByText("GR").parent;
    while (disc && typeof disc.type !== "string") disc = disc.parent;
    expect(disc).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderColor: "#DABDB8",
      borderWidth: 1,
    });
  });

  it.each([
    ["that is free", included],
    ["that can no longer be cancelled", { ...included, cancellable: false }],
    ["whose receipt is in review", paidWith("pending")],
    ["whose receipt was rejected", paidWith("rejected")],
  ])("closes the card of one %s", async (_, evaluation) => {
    const screen = await draw(evaluation, true);

    expectClosedCard(screen.getByTestId("next-evaluation"));
  });

  it("runs each action from inside the card", async () => {
    const actions = { onAttachReceipt: jest.fn(), onCancel: jest.fn(), onMove: jest.fn() };
    const screen = await render(
      <NextEvaluationCard
        {...actions}
        cancelWindow="2 h 30"
        evaluation={
          { ...paidWith("rejected"), cancellable: true } as unknown as ClientEvaluationDto
        }
        moving={false}
        secondary
        uploading={false}
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Subir comprobante" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar evaluación" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar evaluación" }));
    expect(actions.onAttachReceipt).toHaveBeenCalledTimes(1);
    expect(actions.onMove).toHaveBeenCalledTimes(1);
    expect(actions.onCancel).toHaveBeenCalledTimes(1);
  });

  it("stays closed and drops its actions while she moves one", async () => {
    const screen = await draw(included, true, "2 h 30", true);

    expectClosedCard(screen.getByTestId("next-evaluation"));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
