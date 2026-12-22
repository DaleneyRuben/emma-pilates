import { fireEvent, render, within } from "@testing-library/react-native";

import { expectBetweenLines, expectButtonBlock, expectFlush } from "../block-test-support";
import { FreezeCard } from "./freeze-card";
import { PauseCard } from "./pause-card";
import { ActionRow, ActionRows, NoticeList } from "./subscription-actions";
import { DetailRows } from "./subscription-parts";

jest.mock("../client-fetcher", () => ({ useClientFetcher: () => jest.fn() }));

const pause = (regularization: "awaiting_receipt" | "in_review") => ({
  paymentId: "payment-9",
  reason: "El banco no muestra la transferencia.",
  observedAt: "2026-11-27T15:00:00.000Z",
  amountDueCentavos: 186_200,
  regularization,
});

// Follow-up 344s: what stays between lines starts and ends with them.
describe("Mi plan's blocks between lines", () => {
  it("keeps every row of «Detalles» and its rules flush", async () => {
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
    expectBetweenLines(group);
    expect(group.children).toHaveLength(3);
    for (const child of group.children) expectFlush(child as never);
  });

  it("keeps «Pausar plan» flush, open or off", async () => {
    const screen = await render(
      <ActionRows>
        <ActionRow
          icon="circlePause"
          label="Pausar plan"
          note="Hasta 15 días"
          onPress={jest.fn()}
        />
        <ActionRow icon="circlePause" label="Pausar" note="Ya no se puede pausar" />
      </ActionRows>,
    );

    const row = screen.getByRole("button", { name: "Pausar plan" });
    expectFlush(row);
    expectFlush(screen.getByLabelText("Pausar. Ya no se puede pausar"));
    expectBetweenLines(row.parent);
  });

  it("keeps the next plan's notice flush", async () => {
    const screen = await render(
      <NoticeList notices={[{ icon: "calendar", text: "Tu próximo plan empieza el dom 29." }]} />,
    );

    const list = screen.getByTestId("subscription-notices");
    expectBetweenLines(list);
    expectFlush(list.children[0] as never);
  });

  it("keeps the Freeze's row, detail and note flush", async () => {
    const screen = await render(
      <FreezeCard
        freeze={
          { id: "f", state: "approved", startsOn: "2026-12-07", endsOn: "2026-12-13" } as never
        }
        onWithdrawn={jest.fn()}
        planEndsOn="2027-02-24"
        queued={{}}
        state="approved"
      />,
    );

    const card = screen.getByTestId("freeze-card");
    expectBetweenLines(card);
    const summary = within(card).getByRole("button");
    expectFlush(summary);
    await fireEvent.press(summary);
    // Each rule sits above its line, so the card's own line is the only one at the foot.
    for (const line of [
      screen.getByText("Días").parent,
      screen.getByText("Tus reservas de esos días volvieron a tu plan."),
    ]) {
      expectFlush(line);
      expect(line).toHaveStyle({ borderTopWidth: 1 });
      expect(line).not.toHaveStyle({ borderBottomWidth: 1 });
    }
  });
});

// C12s: with the button there are no lines, and the title keeps 6 pt above it.
describe("Mi plan's paused block", () => {
  it("draws «Regularizar mi pago» as wide as the plan card", async () => {
    const screen = await render(
      <PauseCard onRegularize={jest.fn()} pause={pause("awaiting_receipt") as never} />,
    );

    const block = screen.getByTestId("subscription-pause");
    expectButtonBlock(block);
    expect(block).toHaveStyle({ gap: 10, paddingTop: 6 });
  });

  it("keeps the review line between flush lines, as it has no button", async () => {
    const screen = await render(
      <PauseCard onRegularize={jest.fn()} pause={pause("in_review") as never} />,
    );

    expectBetweenLines(screen.getByTestId("subscription-pause"));
  });
});
