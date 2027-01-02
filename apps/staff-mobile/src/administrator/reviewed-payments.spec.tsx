import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { decisionLine, groupByDecisionDay } from "./reviewed-payments-format";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};
const submittedAt = new Date(Date.now() - 20 * 60_000).toISOString();
const justNow = new Date(Date.now() - 1_000).toISOString();
const dayBefore = new Date(Date.now() - 24 * 60 * 60_000).toISOString();

type Decided = {
  id: string;
  clientName: string;
  outcome: "approved" | "rejected" | "voided";
  decidedAt: string;
  decidedByName: string;
  voidedAt?: string;
  voidedByName?: string;
  observedAt?: string;
  observedByName?: string;
  paused?: boolean;
  regularizationPending?: boolean;
};
const decided = (input: Decided) => ({
  amountDueCentavos: input.outcome === "rejected" ? 47_600 : 69_700,
  clientPhoto: null,
  kind: "plan" as const,
  planName: "Paquete de 12 clases",
  ...input,
});

const sofia = decided({
  id: "payment-sofia",
  clientName: "Sofía Guzmán",
  outcome: "approved",
  decidedAt: justNow,
  decidedByName: "Paola Mendoza",
});
const mariana = decided({
  id: "payment-mariana",
  clientName: "Mariana Peña",
  outcome: "rejected",
  decidedAt: justNow,
  decidedByName: "Andrea Vaca Díez",
});
const valeria = decided({
  id: "payment-valeria",
  clientName: "Valeria Quiroga",
  outcome: "approved",
  decidedAt: dayBefore,
  decidedByName: "Paola Mendoza",
});

const review = {
  amountDueCentavos: 69_700,
  classAllowance: 12,
  clientName: "Sofía Guzmán",
  creditAppliedCentavos: 0,
  decidedAt: justNow,
  decidedByName: "Paola Mendoza",
  durationDays: 30,
  durationMonths: 1,
  id: "payment-sofia",
  method: "transfer",
  planId: "plan-1",
  planName: "Paquete de 12 clases",
  planPriceCentavos: 69_700,
  receipt: null,
  receiptUrl: null,
  rejectionReason: null,
  state: "confirmed",
  submittedAt,
  subscriptionId: null,
};

async function openReviewed(pages: Record<string, unknown>) {
  const screen = await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher({
          "/api/v1/staff-members/current": () => jsonResponse(administrator),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
          "/api/v1/administrator/payments/pending": () => jsonResponse([]),
          "/api/v1/administrator/payments/payment-sofia": () => jsonResponse(review),
          ...Object.fromEntries(
            Object.entries(pages).map(([path, page]) => [path, () => jsonResponse(page)]),
          ),
        }),
        "administrator",
      )}
    />,
  );
  // Follow-up 329: with nothing to confirm, the home's «Todo al día» still opens Pagos.
  await fireEvent.press(
    await screen.findByTestId("administrator-home-all-clear", {}, { timeout: 10_000 }),
  );
  await screen.findByRole("header", { name: "Pagos" }, { timeout: 10_000 });
  await fireEvent.press(screen.getByRole("tab", { name: "Revisados" }));
  return screen;
}

describe("Pagos · Revisados (follow-up 329)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists the decided payments by day with who decided each, then the next page", async () => {
    const screen = await openReviewed({
      "/api/v1/administrator/payments/decided": { items: [sofia, mariana], nextCursor: "next" },
      "/api/v1/administrator/payments/decided?cursor=next": {
        items: [valeria],
        nextCursor: null,
      },
    });

    const approved = await screen.findByTestId("reviewed-payment-payment-sofia");
    // The day's title; the back button names «Inicio» since redesign round 2.
    expect(screen.getByText("Hoy")).toBeOnTheScreen();
    expect(screen.getByText("2 pagos")).toBeOnTheScreen();
    const line = within(approved).getByText(/^Confirmado por Paola · \d\d:\d\d$/);
    // Small decisions (E-D02b, E-D02bT): the decision line wraps to a second
    // line instead of losing its time to «…».
    expect(line.props.numberOfLines).toBe(2);
    const rejected = screen.getByTestId("reviewed-payment-payment-mariana");
    expect(within(rejected).getByText(/^Rechazado por Andrea · \d\d:\d\d$/)).toBeOnTheScreen();
    // Board A: a rejected payment's amount is struck.
    expect(screen.getByTestId("reviewed-payment-amount-payment-mariana")).toHaveStyle({
      textDecorationLine: "line-through",
    });
    expect(screen.getByTestId("reviewed-payment-amount-payment-sofia")).not.toHaveStyle({
      textDecorationLine: "line-through",
    });
    expect(screen.queryByText("Valeria Quiroga")).toBeNull();

    await fireEvent.press(screen.getByTestId("reviewed-payments-more"));

    expect(await screen.findByText("Valeria Quiroga")).toBeOnTheScreen();
    expect(screen.getByText("Ayer")).toBeOnTheScreen();
    expect(screen.getByText("1 pago")).toBeOnTheScreen();
    expect(screen.queryByTestId("reviewed-payments-more")).toBeNull();
  });

  it("opens a decided payment's review, which names who approved it and when", async () => {
    const screen = await openReviewed({
      "/api/v1/administrator/payments/decided": { items: [sofia], nextCursor: null },
    });

    await fireEvent.press(await screen.findByTestId("reviewed-payment-payment-sofia"));

    const row = await screen.findByTestId("review-decided-by");
    // E-D06 (decision 5.3): «Confirmado por», with the full name.
    expect(within(row).getByText("Confirmado por Paola Mendoza")).toBeOnTheScreen();
    expect(screen.queryByTestId("review-confirm")).toBeNull();
  });

  // Follow-up 331 (board S3): who observed a sale, on hold, and a voided one.
  // E-D02d (decision 5.3): «Esperando nuevo comprobante»; a voided one says only who voided it.
  it("tags an observed sale «Esperando nuevo comprobante» and names who voided one", async () => {
    const screen = await openReviewed({
      "/api/v1/administrator/payments/decided": {
        items: [
          {
            ...valeria,
            decidedAt: justNow,
            observedAt: justNow,
            observedByName: "Andrea Vaca Díez",
            paused: true,
          },
          {
            ...sofia,
            outcome: "voided",
            voidedAt: justNow,
            voidedByName: "Emma Rojas",
          },
        ],
        nextCursor: null,
      },
    });

    const observed = await screen.findByTestId("reviewed-payment-payment-valeria");
    // E-D02d: the hour goes with who said so, never alone on a line.
    expect(
      within(observed).getByText(/^El dinero no llegó · Andrea\u00a0·\u00a0\d\d:\d\d$/, {
        normalizer: (text) => text,
      }),
    ).toBeOnTheScreen();
    expect(within(observed).getByText("Esperando nuevo comprobante")).toBeOnTheScreen();
    // Tester BUG8: the long tag sits under the text, so the name keeps its width.
    expect(
      within(screen.getByTestId("reviewed-payment-payment-valeria-foot")).getByText(
        "Esperando nuevo comprobante",
      ),
    ).toBeOnTheScreen();
    // Tester (final recheck): on a phone the tag wraps instead of cutting to «comprob…».
    expect(
      within(observed).getByText("Esperando nuevo comprobante").props.numberOfLines,
    ).toBeUndefined();
    expect(screen.getByTestId("reviewed-payment-tag-payment-valeria")).toHaveStyle({
      flexShrink: 1,
    });
    // E-D02d, E-D02e: the tag sits 2 pt under the decision line, which may wrap.
    expect(screen.getByTestId("reviewed-payment-payment-valeria-foot")).toHaveStyle({
      marginTop: 2,
    });
    expect(
      within(observed).getByText(/^El dinero no llegó · Andrea · \d\d:\d\d$/).props.numberOfLines,
    ).toBe(2);
    expect(screen.getByTestId("reviewed-payment-amount-payment-valeria")).not.toHaveStyle({
      textDecorationLine: "line-through",
    });
    const voided = screen.getByTestId("reviewed-payment-payment-sofia");
    expect(within(voided).getByText("Anulado por Emma")).toBeOnTheScreen();
    // One status per row (§4): the line says it, no tag.
    expect(within(voided).queryByTestId("reviewed-payment-tag-payment-sofia")).toBeNull();
    expect(screen.getByTestId("reviewed-payment-amount-payment-sofia")).toHaveStyle({
      textDecorationLine: "line-through",
    });
  });

  // AFT-042: one state per payment. Once her new receipt arrived, Revisados
  // stops saying it waits and reads «Nuevo comprobante», as Por revisar does.
  it("tags an observed sale whose new receipt arrived «Nuevo comprobante»", async () => {
    const screen = await openReviewed({
      "/api/v1/administrator/payments/decided": {
        items: [
          {
            ...valeria,
            decidedAt: justNow,
            observedAt: justNow,
            observedByName: "Andrea Vaca Díez",
            paused: true,
            regularizationPending: true,
          },
        ],
        nextCursor: null,
      },
    });

    const observed = await screen.findByTestId("reviewed-payment-payment-valeria");
    expect(screen.getByTestId("reviewed-payment-tag-payment-valeria")).toHaveTextContent(
      "Nuevo comprobante",
    );
    expect(within(observed).queryByText("Esperando nuevo comprobante")).toBeNull();
    expect(
      within(observed).getByText(/^El dinero no llegó · Andrea · \d\d:\d\d$/),
    ).toBeOnTheScreen();
  });

  it("says so when nothing has been reviewed yet", async () => {
    const screen = await openReviewed({
      "/api/v1/administrator/payments/decided": { items: [], nextCursor: null },
    });

    await waitFor(() =>
      expect(screen.getByText("Todavía no hay pagos revisados.")).toBeOnTheScreen(),
    );
    // The empty queue keeps its one small line above the selector.
    expect(screen.getByTestId("pending-payments-all-clear")).toBeOnTheScreen();
  });
});

describe("the Revisados words", () => {
  const at = (iso: string) => decided({ ...sofia, decidedAt: iso });
  // 2026-12-04 10:30 in La Paz.
  const now = new Date("2026-12-04T14:30:00.000Z");

  it("groups by the La Paz day: Hoy, Ayer, then the date", () => {
    const days = groupByDecisionDay(
      [
        at("2026-12-04T14:15:00.000Z"),
        at("2026-12-04T04:30:00.000Z"),
        at("2026-12-04T03:30:00.000Z"),
        at("2026-12-02T15:00:00.000Z"),
      ],
      now,
    );
    expect(days.map((day) => [day.heading, day.payments.length])).toEqual([
      ["Hoy", 2],
      ["Ayer", 1],
      ["mié 2 dic", 1],
    ]);
  });

  it("names the decider by first name, and who voided a voided one", () => {
    expect(decisionLine(at("2026-12-04T14:15:00.000Z"))).toBe("Confirmado por Paola · 10:15");
    expect(
      decisionLine(
        decided({
          ...valeria,
          outcome: "voided",
          decidedAt: "2026-12-02T14:15:00.000Z",
          voidedAt: "2026-12-04T13:40:00.000Z",
          voidedByName: "Andrea Vaca Díez",
        }),
      ),
    ).toBe("Anulado por Andrea");
    expect(
      decisionLine(
        decided({ ...mariana, decidedAt: "2026-12-04T13:40:00.000Z", decidedByName: "" }),
      ),
    ).toBe("Rechazado · 09:40");
  });
});
