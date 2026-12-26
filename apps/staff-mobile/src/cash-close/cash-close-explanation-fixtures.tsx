import { fireEvent } from "@testing-library/react-native";
import { ApiReadError } from "@pilates/mobile-core";

import { assistant, assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { jsonResponse } from "../test-support";

const todayPath = "/api/v1/cash-closes/today?branchId=branch-centro";
const explainPath = "POST /api/v1/cash-closes/close-1/explanations";
export const question = "¿Cuánto efectivo hay en la caja?";
export const closed = {
  id: "close-1",
  branchId: "branch-centro",
  businessDate: "2026-11-27",
  expectedCentavos: 85_000,
  cashPaymentCount: 3,
  countedCentavos: 84_000,
  differenceCentavos: -1_000,
  note: null as string | null,
  closedAt: "2026-11-27T13:32:00.000Z",
  closedByName: "Camila Rojas",
  explanation: null as object | null | undefined,
};
export const over = { ...closed, countedCentavos: 85_550, differenceCentavos: 550 };
export const said = (reason: string, detail: string | null = null, id = "said-1") => ({
  id,
  reason,
  detail,
  explainedAt: "2026-11-27T13:40:00.000Z",
  explainedByName: "Camila Rojas",
});

/** The Caja tab, with today's read before and after an answer, and what was sent. */
export async function openCash(
  reads: (object | "offline")[],
  answers: (() => Response | Promise<Response>)[] = [],
  fails: () => boolean = () => false,
  /** Holds the reads that follow an answer. */
  wait?: Promise<void>,
) {
  const sent: { body: Record<string, unknown>; key: string | null }[] = [];
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "/api/v1/staff-members/current": () =>
      jsonResponse({
        ...assistant,
        branches: [...assistant.branches, { id: "branch-urubo", name: "Urubó" }],
      }),
    "/api/v1/cash-closes/today?branchId=branch-urubo": () =>
      jsonResponse({
        branchId: "branch-urubo",
        businessDate: "2026-11-27",
        expectedCentavos: 0,
        cashPaymentCount: 0,
        blindCount: true,
        close: null,
        toExplain: null,
      }),
    [todayPath]: async () => {
      // As the app's own fetcher reports a server error.
      if (fails()) throw new ApiReadError(500, "internal_error");
      if (sent.length > 0) await wait;
      const read = sent.length > 0 ? (reads[1] ?? reads[0]) : reads[0];
      if (read === "offline") throw new TypeError("Network request failed");
      return jsonResponse({
        branchId: "branch-centro",
        businessDate: "2026-11-27",
        expectedCentavos: 85_000,
        cashPaymentCount: 3,
        blindCount: true,
        close: null,
        toExplain: null,
        ...read,
      });
    },
    "POST /api/v1/cash-closes": () => jsonResponse(closed, 201),
    [explainPath]: (init) => {
      sent.push({
        body: JSON.parse(String(init?.body)) as Record<string, unknown>,
        key: new Headers(init?.headers).get("idempotency-key"),
      });
      const next = answers[sent.length - 1];
      return next === undefined ? jsonResponse(said("wrong_change"), 201) : next();
    },
  });
  await fireEvent.press(screen.getByTestId("tab-cash"));
  return { screen, sent };
}
