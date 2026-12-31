import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, colors } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { closed, openCash, over, question, said } from "./cash-close-explanation-fixtures";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };
const answer = (name: string) => ({ name });

// 17B (owner, 2026-12-24): what happened when the cash does not match.
describe("«¿Qué pasó?» in Caja", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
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

  // V13-6: the read after the close ends while her answer is on its way.
  it("keeps the voided sales read after the close once she answers", async () => {
    const day = {
      branchId: "branch-centro",
      businessDate: "2026-11-27",
      expectedCentavos: 85_000,
      cashPaymentCount: 3,
      blindCount: true,
      close: null,
      toExplain: null,
      voidedCashCentavos: 19_040,
    };
    let read: (response: Response) => void = () => {};
    let save: (response: Response) => void = () => {};
    let isClosed = false;
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/cash-closes/today?branchId=branch-centro": () =>
        isClosed
          ? new Promise<Response>((resolve) => {
              read = resolve;
            })
          : jsonResponse(day),
      "POST /api/v1/cash-closes": () => {
        isClosed = true;
        return jsonResponse(closed, 201);
      },
      "POST /api/v1/cash-closes/close-1/explanations": () =>
        new Promise<Response>((resolve) => {
          save = resolve;
        }),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));
    await fireEvent.changeText(await screen.findByLabelText(question), "840");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar caja" }));
    const left = screen.getByTestId("cash-close-confirmation-modal").props.onDismiss as () => void;
    await fireEvent.press(screen.getByTestId("cash-close-confirm"));
    await waitFor(() => expect(screen.queryByText("¿Cerrar la caja de hoy?")).toBeNull());
    await act(() => left());
    const sheet = within(await screen.findByTestId("difference-question"));
    await fireEvent.press(sheet.getByRole("button", answer("Di mal el cambio")));

    await act(async () =>
      read(jsonResponse({ ...day, close: closed, voidedCashCentavos: 23_800 })),
    );
    const voided = "Ventas anuladas (efectivo en caja), Bs 238";
    expect(await screen.findByLabelText(voided, hidden)).toBeOnTheScreen();
    await act(async () => save(jsonResponse(said("wrong_change"), 201)));

    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    expect(screen.getByText("Di mal el cambio")).toBeOnTheScreen();
    expect(screen.getByLabelText(voided)).toBeOnTheScreen();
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
  // Review of batch 2: an earlier day has left Caja by then, so its card
  // cannot say what was saved.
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
});
