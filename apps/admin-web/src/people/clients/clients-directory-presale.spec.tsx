import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { clientPage, clientRow, clientsPath } from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const withoutPlan = {
  planName: null,
  subscriptionStatus: "none" as const,
  remainingClassAllowance: null,
  originalClassAllowance: null,
  planEndsOn: null,
};
const gilian = clientRow("Gilian Torres", {
  ...withoutPlan,
  phone: "+59170000021",
  presaleRequestedAt: "2026-12-17T14:00:00.000Z",
});
const jimena = clientRow("Jimena Soria Paz", {
  ...withoutPlan,
  phone: null,
  presaleRequestedAt: "2026-12-14T14:00:00.000Z",
});

const reads: URLSearchParams[] = [];
const clientTable = (presale: number, presaleTold = false) =>
  http.get(apiUrl(clientsPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    reads.push(params);
    const asked = params.get("filter") === "presale";
    const items = asked ? [gilian, jimena].slice(0, presale) : [gilian, jimena];
    return jsonResponse(
      clientPage(items, { presaleClientCount: presale, presaleTold }),
    );
  });

const chip = (name: string) =>
  within(screen.getByRole("group", { name: "Filtrar clientas" })).getByRole(
    "button",
    { name },
  );

// Follow-up 338b (RW-clientas-avisame): «Avísame · N», second, lists who
// asked to hear when the preventa starts, newest first, with the day each
// asked; a bell line says what reaches them.
describe("Clientas › «Avísame»", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
  });

  it("puts «Avísame · N» right after «Todas»", async () => {
    server.use(...signedInHandlers(), clientTable(2));
    renderAdmin("/clientas");
    await screen.findByRole("cell", { name: /Gilian Torres/ });

    const chips = within(
      screen.getByRole("group", { name: "Filtrar clientas" }),
    ).getAllByRole("button");
    expect(chips.slice(0, 3).map((button) => button.textContent)).toEqual([
      expect.stringMatching(/^Todas · \d+$/),
      "Avísame · 2",
      "Por vencer · 4",
    ]);
  });

  it("lists who asked with her mobile, the day she asked, and the bell line", async () => {
    server.use(...signedInHandlers(), clientTable(2));
    const { user } = renderAdmin("/clientas");
    await screen.findByRole("cell", { name: /Gilian Torres/ });
    expect(
      screen.queryByText(/pidieron que les avisemos/),
    ).not.toBeInTheDocument();

    await user.click(chip("Avísame · 2"));

    await waitFor(() => expect(reads.at(-1)?.get("filter")).toBe("presale"));
    expect(
      await screen.findByText(
        "2 clientas pidieron que les avisemos cuando empiece la preventa. Les llega una notificación cuando haya planes visibles y fecha de apertura.",
      ),
    ).toBeInTheDocument();
    const first = screen.getByRole("cell", { name: /Gilian Torres/ })
      .parentElement as HTMLElement;
    expect(
      within(first).getByText("Pidió aviso el jue 17 dic"),
    ).toBeInTheDocument();
    const second = screen.getByRole("cell", { name: /Jimena Soria Paz/ })
      .parentElement as HTMLElement;
    expect(
      within(second).getByText("Pidió aviso el lun 14 dic"),
    ).toBeInTheDocument();
    expect(within(second).getByText("Sin celular")).toBeInTheDocument();
  });

  it("speaks of one clienta in the singular", async () => {
    server.use(...signedInHandlers(), clientTable(1));
    renderAdmin("/clientas?filter=presale");

    expect(
      await screen.findByText(
        "1 clienta pidió que le avisemos cuando empiece la preventa. Le llega una notificación cuando haya planes visibles y fecha de apertura.",
      ),
    ).toBeInTheDocument();
  });

  // Audit V04-7: it promised a notice that had already gone out.
  it.each([
    [
      2,
      "2 clientas pidieron que les avisemos cuando empiece la preventa. Ya les avisamos.",
    ],
    [
      1,
      "1 clienta pidió que le avisemos cuando empiece la preventa. Ya le avisamos.",
    ],
  ])("says they were told (%i)", async (count, line) => {
    server.use(...signedInHandlers(), clientTable(count, true));
    renderAdmin("/clientas?filter=presale");

    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("says nobody asked yet, without the bell line", async () => {
    server.use(...signedInHandlers(), clientTable(0));
    renderAdmin("/clientas?filter=presale");

    expect(
      await screen.findByText("Ninguna clienta pidió aviso de la preventa."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/avisemos cuando empiece la preventa/),
    ).not.toBeInTheDocument();
  });
});
