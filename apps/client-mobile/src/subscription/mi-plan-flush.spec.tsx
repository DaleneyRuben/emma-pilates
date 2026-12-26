import { fireEvent, render, within } from "@testing-library/react-native";

import { expectFlush, expectOpenBlock } from "../block-test-support";
import { FreezeCard } from "./freeze-card";
import { PauseCard } from "./pause-card";
import { ActionRow, ActionRows, InfoRow } from "./subscription-actions";
import { DetailRows } from "./subscription-parts";

jest.mock("../client-fetcher", () => ({ useClientFetcher: () => jest.fn() }));

const pause = (regularization: "awaiting_receipt" | "in_review") => ({
  paymentId: "payment-9",
  reason: "El banco no muestra la transferencia.",
  observedAt: "2026-11-27T15:00:00.000Z",
  amountDueCentavos: 186_200,
  regularization,
});

// Follow-up 370: no lines around a single message or a list.
describe("Mi plan's blocks on the ground", () => {
  it("keeps the rows of «Detalles» flush, with no lines", async () => {
    const screen = await render(
      <DetailRows
        rows={[
          ["Empezó", "vie 27 nov"],
          ["Vence", "sáb 26 dic"],
        ]}
        title="Detalles"
      />,
    );

    const group = screen.getByTestId("detail-rows-Detalles");
    expectOpenBlock(group);
    expect(group.children).toHaveLength(2);
    for (const child of group.children) expectFlush(child as never);
  });

  it("keeps «Pausar plan» flush", async () => {
    const screen = await render(
      <ActionRows>
        <ActionRow
          icon="circlePause"
          label="Pausar plan"
          note="Hasta 15 días"
          onPress={jest.fn()}
        />
      </ActionRows>,
    );

    const row = screen.getByRole("button", { name: "Pausar plan" });
    expectFlush(row);
    expectOpenBlock(row.parent);
  });

  it("keeps the next plan's notice flush", async () => {
    const screen = await render(
      <ActionRows>
        <InfoRow icon="calendar" text="Tu próximo plan empieza el dom 29." />
      </ActionRows>,
    );

    const list = screen.getByTestId("subscription-rows");
    expectOpenBlock(list);
    expectFlush(list.children[0] as never);
  });

  it("keeps the Freeze's row, detail and note flush", async () => {
    const screen = await render(
      <ActionRows>
        <FreezeCard
          freeze={
            { id: "f", state: "approved", startsOn: "2026-12-07", endsOn: "2026-12-13" } as never
          }
          onWithdrawn={jest.fn()}
          planEndsOn="2027-02-24"
          state="approved"
        />
      </ActionRows>,
    );

    expectOpenBlock(screen.getByTestId("subscription-rows"));
    const card = screen.getByTestId("freeze-card");
    const summary = within(card).getByRole("button");
    expectFlush(summary);
    await fireEvent.press(summary);
    for (const line of [
      screen.getByText("Días").parent,
      screen.getByText("Tus reservas de esos días volvieron a tu plan."),
    ]) {
      expectFlush(line);
      expect(line).not.toHaveStyle({ borderTopWidth: 1 });
    }
  });
});

// C12s (follow-up 361): in the button's place, its words in the middle.
describe("Mi plan's paused block", () => {
  it("draws «Regularizar mi pago» as wide as the column", async () => {
    const screen = await render(
      <PauseCard onRegularize={jest.fn()} pause={pause("awaiting_receipt") as never} />,
    );

    const block = screen.getByTestId("subscription-pause");
    expectOpenBlock(block);
    expect(screen.getByText("No pudimos confirmar tu pago")).toHaveStyle({ textAlign: "center" });
  });

  it("says it is in review, without lines or a button", async () => {
    const screen = await render(
      <PauseCard onRegularize={jest.fn()} pause={pause("in_review") as never} />,
    );

    expectOpenBlock(screen.getByTestId("subscription-pause"));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
