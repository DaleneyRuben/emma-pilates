import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { focusManager } from "@tanstack/react-query";

import { jsonResponse } from "../test-support";
import { closed, openCash, over, question, said } from "./cash-close-explanation-fixtures";

jest.setTimeout(20_000);

/** Back to the app, which reads Caja again. */
const returnToApp = () =>
  act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await new Promise((resolve) => setTimeout(resolve, 100));
  });

// 17B: replies that never came, reads that failed and someone else answering.
describe("«¿Qué pasó?» when something fails", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    focusManager.setFocused(undefined);
    clearMobileQueryCache();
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

  it("shows the correction someone made before her answer was sent again", async () => {
    const { screen } = await openCash(
      [{ close: closed }, { close: { ...closed, explanation: said("unknown", null, "said-2") } }],
      [
        () => Promise.reject(new TypeError("Network request failed")),
        () => jsonResponse(said("wrong_change"), 201),
      ],
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Decir qué pasó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));
    await screen.findByTestId("difference-question-failed");
    await fireEvent.press(screen.getByRole("button", { name: "Di mal el cambio" }));

    await waitFor(() => expect(screen.queryByTestId("difference-question")).toBeNull());
    expect(await screen.findByText("No sé qué pasó")).toBeOnTheScreen();
    expect(screen.queryByText("Di mal el cambio")).toBeNull();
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

  it.each([
    ["keeps the count she is typing", "300"],
    ["says it could not load with nothing typed", ""],
  ])("%s when the server fails a refresh", async (_case, typed) => {
    let fails = false;
    const { screen } = await openCash([{}], [], () => fails);
    await screen.findByLabelText(question);
    if (typed !== "") await fireEvent.changeText(screen.getByLabelText(question), typed);
    fails = true;
    await returnToApp();

    if (typed === "") {
      expect(await screen.findByText("No pudimos cargar la caja de hoy.")).toBeOnTheScreen();
    } else {
      expect(screen.getByLabelText(question)).toHaveProp("value", typed);
      // Erased to type it again.
      await fireEvent.changeText(screen.getByLabelText(question), "");
      expect(screen.getByLabelText(question)).toBeOnTheScreen();
    }
  });

  it("says it could not load once someone else closed the count she was typing", async () => {
    const read: { close?: object } = {};
    let fails = false;
    const { screen } = await openCash([read], [], () => fails);
    await fireEvent.changeText(await screen.findByLabelText(question), "300");
    read.close = closed;
    await returnToApp();
    expect(await screen.findByRole("button", { name: "Decir qué pasó" })).toBeOnTheScreen();
    fails = true;
    await returnToApp();

    expect(await screen.findByText("No pudimos cargar la caja de hoy.")).toBeOnTheScreen();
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
