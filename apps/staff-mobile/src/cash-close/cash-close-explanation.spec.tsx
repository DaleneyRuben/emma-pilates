import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { ApiReadError, clearMobileQueryCache, colors } from "@pilates/mobile-core";
import { focusManager } from "@tanstack/react-query";
import { Dimensions } from "react-native";

import { assistant, assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { jsonResponse } from "../test-support";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };
const todayPath = "/api/v1/cash-closes/today?branchId=branch-centro";
const explainPath = "POST /api/v1/cash-closes/close-1/explanations";
const question = "¿Cuánto efectivo hay en la caja?";
const closed = {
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
const over = { ...closed, countedCentavos: 85_550, differenceCentavos: 550 };
const said = (reason: string, detail: string | null = null, id = "said-1") => ({
  id,
  reason,
  detail,
  explainedAt: "2026-11-27T13:40:00.000Z",
  explainedByName: "Camila Rojas",
});

/** The Caja tab, with today's read before and after an answer, and what was sent. */
async function openCash(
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
const answer = (name: string) => ({ name });

// 17B (owner, 2026-12-24): what happened when the cash does not match.
describe("«¿Qué pasó?» in Caja", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    focusManager.setFocused(undefined);
    clearMobileQueryCache();
  });

  it("asks by itself once the close has left its confirmation, and one tap saves", async () => {
    const { screen, sent } = await openCash([{}]);
    await fireEvent.changeText(await screen.findByLabelText(question), "840");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar caja" }));
    // iOS shows one sheet at a time: Jest's Modal unmounts, so the spec says it left.
    const left = screen.getByTestId("cash-close-confirmation-modal").props.onDismiss as () => void;
    await fireEvent.press(screen.getByTestId("cash-close-confirm"));
    await waitFor(() => expect(screen.queryByText("¿Cerrar la caja de hoy?")).toBeNull());
    expect(screen.queryByTestId("difference-question")).toBeNull();
    await act(() => left());

    const sheet = within(await screen.findByTestId("difference-question"));
    expect(sheet.getByText("Faltan Bs 10")).toHaveStyle({ color: "#6A4643" });
    expect(sheet.getByText("¿Qué pasó?")).toBeOnTheScreen();
    for (const name of [
      "Di mal el cambio",
      "Pagué algo con la caja",
      "No sé qué pasó",
      "Otra cosa",
    ]) {
      expect(sheet.getByRole("button", { name })).toBeEnabled();
    }
    await fireEvent.press(sheet.getByRole("button", answer("Di mal el cambio")));

    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    expect(sent).toEqual([
      {
        body: { detail: null, reason: "wrong_change", replacesId: null },
        key: expect.any(String) as string,
      },
    ]);
    expect(screen.getByText("Qué pasó")).toBeOnTheScreen();
    expect(screen.getByText("Di mal el cambio")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Decir qué pasó" })).toBeNull();
  });

  it("offers other answers for money left over, and «Decir qué pasó» after the X", async () => {
    const { screen } = await openCash([{ close: over }]);
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));

    const sheet = within(screen.getByTestId("difference-question"));
    expect(sheet.getByText("Sobran Bs 5,50")).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Cobré de más" })).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Falta registrar un cobro" })).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: "Di mal el cambio" })).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByTestId("difference-question")).toBeNull();
    expect(screen.getByRole("button", { name: "Decir qué pasó" })).toBeOnTheScreen();
  });

  it.each([
    ["the cash matches", { ...closed, countedCentavos: 85_000, differenceCentavos: 0 }],
    ["a note already said it", { ...closed, note: "Faltó cambio" }],
    ["the server is older than 1.7.0", { ...closed, explanation: undefined }],
  ])("asks nothing when %s", async (_case, close) => {
    const { screen } = await openCash([{ close }]);

    expect(await screen.findByLabelText("Caja cerrada")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Decir qué pasó" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Corregir" })).toBeNull();
  });

  it("asks for words only with «Otra cosa»", async () => {
    const { screen, sent } = await openCash(
      [{ close: closed }],
      [() => jsonResponse(said("other", "Compré agua"), 201)],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Otra cosa" }));

    expect(sent).toEqual([]);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId("difference-question-words"), "  ");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    expect(screen.getByTestId("difference-question-words")).toHaveProp("maxLength", 500);
    await fireEvent.changeText(screen.getByTestId("difference-question-words"), " Compré agua ");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Compré agua")).toBeOnTheScreen();
    expect(sent[0]?.body).toEqual({ detail: "Compré agua", reason: "other", replacesId: null });
  });

  it("keeps the question open when it could not save, and the same answer keeps its key", async () => {
    const { screen, sent } = await openCash(
      [{ close: closed }],
      [() => jsonResponse({ code: "service_unavailable" }, 503)],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));

    expect(
      await screen.findByText("No pudimos guardar tu respuesta. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    expect(sent).toHaveLength(2);
    expect(sent[1]?.key).toBe(sent[0]?.key);
  });

  it("corrects an answer beside the one it had", async () => {
    const { screen, sent } = await openCash(
      [{ close: { ...closed, explanation: said("wrong_change") } }],
      [() => jsonResponse(said("unknown", null, "said-2"), 201)],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Corregir" }));

    const chosen = screen.getByRole("button", { name: "Di mal el cambio" });
    expect(chosen).toBeSelected();
    expect(within(chosen).getByTestId("glyph-check", hidden)).toBeOnTheScreen();
    // The answer it already has is not written twice.
    await fireEvent.press(chosen);
    expect(sent).toEqual([]);
    await fireEvent.press(screen.getByRole("button", { name: "Corregir" }));
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));

    expect(await screen.findByText("No sé qué pasó")).toBeOnTheScreen();
    expect(sent[0]?.body).toMatchObject({ reason: "unknown", replacesId: "said-1" });
  });

  it("shows the answer that stayed when someone else was first", async () => {
    const { screen } = await openCash(
      [{ close: closed }, { close: { ...closed, explanation: said("paid_from_drawer") } }],
      [() => jsonResponse({ code: "cash_close_explanation_changed" }, 409)],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));

    expect(await screen.findByText("Otra persona ya respondió.")).toBeOnTheScreen();
    expect(screen.queryByTestId("difference-question")).toBeNull();
    expect(screen.getByText("Pagué algo con la caja")).toBeOnTheScreen();
    expect(screen.getByTestId("glyph-info", hidden)).toHaveProp("stroke", colors.text);
  });

  it.each([
    ["2026-11-26", closed, "Ayer faltaron Bs 10"],
    ["2026-11-24", over, "El mar 24 sobraron Bs 5,50"],
  ])("reminds of the day %s over the count until it is answered", async (day, close, title) => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1194, height: 834, scale: 2, fontScale: 1 });
    const { screen, sent } = await openCash([
      { toExplain: { ...close, businessDate: day } },
      { toExplain: null },
    ]);
    await fireEvent.changeText(await screen.findByLabelText(question), "300");
    await fireEvent.press(screen.getByRole("button", { name: `${title}. ¿Qué pasó?` }));

    const sheet = within(screen.getByTestId("difference-question"));
    expect(sheet.getByText(title)).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "No sé qué pasó" }));

    await waitFor(() => expect(screen.queryByTestId("earlier-difference")).toBeNull());
    expect(sent).toHaveLength(1);
    // What she had counted stays.
    expect(screen.getByLabelText(question)).toHaveProp("value", "300");
  });

  // Review of 17B: the read behind an answer never takes the count with it.
  it("keeps the count when the connection drops after answering an earlier day", async () => {
    const { screen } = await openCash([
      { toExplain: { ...closed, businessDate: "2026-11-26" } },
      "offline",
    ]);
    await fireEvent.changeText(await screen.findByLabelText(question), "300");
    await fireEvent.press(screen.getByTestId("earlier-difference"));
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));

    await waitFor(() => expect(screen.queryByTestId("earlier-difference")).toBeNull());
    await act(async () => Promise.resolve());
    expect(screen.queryByText("No pudimos cargar la caja de hoy.")).toBeNull();
    expect(screen.getByLabelText(question)).toHaveProp("value", "300");
  });

  it("brings the next earlier day that waits", async () => {
    const { screen } = await openCash([
      { toExplain: { ...closed, businessDate: "2026-11-26" } },
      { toExplain: { ...over, id: "close-0", businessDate: "2026-11-24" } },
    ]);
    await fireEvent.press(await screen.findByTestId("earlier-difference"));
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));

    expect(await screen.findByText("El mar 24 sobraron Bs 5,50")).toBeOnTheScreen();
    expect(screen.queryByTestId("difference-question")).toBeNull();
  });

  it("corrects her own answer when its reply was lost and she taps another", async () => {
    const { screen, sent } = await openCash(
      [{ close: closed }, { close: { ...closed, explanation: said("wrong_change") } }],
      [
        () => Promise.reject(new TypeError("Network request failed")),
        () => jsonResponse(said("unknown", null, "said-2"), 201),
      ],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await screen.findByTestId("difference-question-failed");
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));

    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    expect(sent[1]?.body).toMatchObject({ reason: "unknown", replacesId: "said-1" });
    expect(sent[1]?.key).not.toBe(sent[0]?.key);
    expect(screen.queryByText("Otra persona ya respondió.")).toBeNull();
    expect(screen.getByText("No sé qué pasó")).toBeOnTheScreen();
  });

  // Review of batch 2: an earlier day has left Caja by then, so its card
  // cannot say what was saved.
  it("corrects her own answer about an earlier day when its reply was lost", async () => {
    const { screen, sent } = await openCash(
      [{ toExplain: { ...closed, businessDate: "2026-11-26" } }, { toExplain: null }],
      [
        () => Promise.reject(new TypeError("Network request failed")),
        () => jsonResponse(said("wrong_change"), 201),
        () => jsonResponse(said("unknown", null, "said-2"), 201),
      ],
    );
    await fireEvent.press(await screen.findByTestId("earlier-difference"));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await screen.findByTestId("difference-question-failed");
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));

    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    expect(sent).toHaveLength(3);
    expect(sent[1]).toEqual(sent[0]);
    expect(sent[2]?.body).toMatchObject({ reason: "unknown", replacesId: "said-1" });
    expect(screen.queryByText("Otra persona ya respondió.")).toBeNull();
  });

  it("answers anew once Caja shows what followed the lost answer", async () => {
    const { screen, sent } = await openCash(
      [{ close: closed }, { close: { ...closed, explanation: said("unknown", null, "said-2") } }],
      [
        () => Promise.reject(new TypeError("Network request failed")),
        () => jsonResponse(said("wrong_change", null, "said-3"), 201),
      ],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await screen.findByTestId("difference-question-failed");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Corregir" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));

    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]?.key).not.toBe(sent[0]?.key);
    expect(sent[1]?.body).toMatchObject({ reason: "wrong_change", replacesId: "said-2" });
  });

  it("knows her lost answer when she opens the question again", async () => {
    const { screen, sent } = await openCash(
      [{ close: closed }, "offline"],
      [
        () => Promise.reject(new TypeError("Network request failed")),
        () => jsonResponse(said("wrong_change"), 201),
      ],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await screen.findByTestId("difference-question-failed");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));

    expect(await screen.findByRole("button", { name: "Corregir" })).toBeOnTheScreen();
    expect(sent[1]?.key).toBe(sent[0]?.key);
  });

  it("shows the answer that was saved after all when she closes the question", async () => {
    const { screen } = await openCash(
      [{ close: closed }, { close: { ...closed, explanation: said("wrong_change") } }],
      [() => Promise.reject(new TypeError("Network request failed"))],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await screen.findByTestId("difference-question-failed");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    expect(await screen.findByRole("button", { name: "Corregir" })).toBeOnTheScreen();
    expect(screen.getByText("Di mal el cambio")).toBeOnTheScreen();
  });

  it("waits on the tapped answer, with the others and the X still", async () => {
    let reply: (response: Response) => void = () => undefined;
    const { screen } = await openCash(
      [{ close: closed }],
      [() => new Promise<Response>((resolve) => (reply = resolve))],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    // «Volver» from «Otra cosa» leaves the answers as they were.
    await fireEvent.press(screen.getByRole("button", { name: "Otra cosa" }));
    await fireEvent.press(screen.getByRole("button", { name: "Volver" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));

    expect(await screen.findByTestId("difference-answer-saving", hidden)).toBeOnTheScreen();
    expect(screen.getByTestId("difference-answer-wrong_change")).toHaveStyle({ opacity: 1 });
    const waiting = screen.getByTestId("difference-answer-unknown");
    expect(waiting).toBeDisabled();
    expect(waiting).toHaveStyle({ opacity: 0.45 });
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.getByTestId("difference-question")).toBeOnTheScreen();
    await act(async () => reply(jsonResponse(said("wrong_change"), 201)));
    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
  });

  // Asked on 2026-12-24: over what is saved a server error shows as a failure,
  // except while she has something typed.
  it.each([
    ["keeps the count she is typing", "300"],
    ["says it could not load with nothing typed", ""],
  ])("%s when the server fails a refresh", async (_case, typed) => {
    let fails = false;
    const { screen } = await openCash([{}], [], () => fails);
    await screen.findByLabelText(question);
    if (typed !== "") await fireEvent.changeText(screen.getByLabelText(question), typed);
    fails = true;
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    if (typed === "") {
      expect(await screen.findByText("No pudimos cargar la caja de hoy.")).toBeOnTheScreen();
    } else {
      expect(screen.getByLabelText(question)).toHaveProp("value", typed);
    }
  });

  it("says that someone else answered only at its own Branch", async () => {
    let reread: () => void = () => undefined;
    const wait = new Promise<void>((resolve) => (reread = resolve));
    const { screen } = await openCash(
      [{ close: closed }, { close: { ...closed, explanation: said("paid_from_drawer") } }],
      [() => jsonResponse({ code: "cash_close_explanation_changed" }, 409)],
      () => false,
      wait,
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "No sé qué pasó" }));
    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    await fireEvent.press(screen.getByRole("button", { name: "Urubó" }));
    expect(await screen.findByLabelText(question)).toBeOnTheScreen();
    await act(async () => {
      reread();
      await wait;
      await Promise.resolve();
    });
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.queryByText("Otra persona ya respondió.")).toBeNull();
  });
});
