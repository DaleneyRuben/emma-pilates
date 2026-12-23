import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { administratorProfile, requestedFreeze } from "./freeze-fixtures";

jest.setTimeout(30_000);

// E9 A + B (owner 2026-11-19): the review ends with «Aprobar»; «Rechazar con
// un motivo» opens the refusal step with its reason, message and notice.
const openReview = async () => {
  const decisions: unknown[] = [];
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () => jsonResponse(administratorProfile),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse([requestedFreeze]),
    "/api/v1/administrator/freezes/decided": () => jsonResponse([]),
    [`/api/v1/administrator/freezes/${requestedFreeze.id}`]: () => jsonResponse(requestedFreeze),
    [`POST /api/v1/administrator/freezes/${requestedFreeze.id}/decision`]: (init) => {
      const body = JSON.parse(String(init?.body)) as { decision: string };
      decisions.push(body);
      return jsonResponse({ state: body.decision });
    },
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await waitFor(() => expect(screen.getByRole("button", { name: /^Pausas/ })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: /^Pausas/ }));
  const row = `Revisar la pausa de ${requestedFreeze.clientName}`;
  await fireEvent.press(await screen.findByRole("button", { name: row }));
  await screen.findByRole("button", { name: "Aprobar" });
  return { decisions, screen };
};

describe("reviewing and refusing a freeze", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the request as the review card and approves in one tap", async () => {
    const { decisions, screen } = await openReview();

    const card = within(screen.getByTestId("freeze-review-card"));
    expect(card.getByText("LF")).toBeOnTheScreen();
    expect(card.getByText("Lucía Fernández")).toBeOnTheScreen();
    expect(card.getByText("Pide pausar del lun 9 al dom 15 nov (7 días)")).toBeOnTheScreen();
    expect(card.getByText("Trimestral 36 clases")).toBeOnTheScreen();
    expect(card.getByText("Vencería")).toBeOnTheScreen();
    expect(card.getByText("vie 12 feb (antes vie 5 feb)")).toBeOnTheScreen();
    expect(card.getByText("Viaje de trabajo")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Aprobar" }));
    await waitFor(() => expect(decisions).toEqual([{ decision: "approved" }]));
    expect(await screen.findByText("La clienta ya fue avisada.")).toBeOnTheScreen();
  });

  // Audit SC-02 (E-D09): a 600 hero with the white disc, the name in Lora 24
  // and the request in white, then a separate white card of the data rows.
  it("draws the request as a 600 hero over a white card of rows", async () => {
    const { screen } = await openReview();

    const hero = screen.getByTestId("freeze-review-hero");
    expect(hero).toHaveStyle({ backgroundColor: "#DABDB8" });
    const inHero = within(hero);
    expect(inHero.getByText("LF")).toHaveStyle({ color: "#4A4A4A" });
    expect(inHero.getByText("Lucía Fernández")).toHaveStyle({
      ...textVariants.cifra,
      color: "#6A4643",
    });
    expect(inHero.getByText("Pide pausar del lun 9 al dom 15 nov (7 días)")).toHaveStyle({
      ...textVariants.compacto,
      color: "#6A4643",
    });
    const data = within(screen.getByTestId("freeze-review-data"));
    expect(data.getByText("Plan")).toHaveStyle(textVariants.compacto);
    expect(data.getByText("Trimestral 36 clases")).toHaveStyle(textVariants["compacto-600"]);
    expect(data.queryByText("Lucía Fernández")).toBeNull();
  });

  it("refuses with the chosen reason and her message", async () => {
    const { decisions, screen } = await openReview();

    await fireEvent.press(screen.getByRole("button", { name: "Rechazar con un motivo" }));
    expect(await screen.findByText("Rechazar pausa")).toBeOnTheScreen();
    // Redesign round 2 (E-D11): no subtitle, no example, no «Volver»; OQ-24 (a)
    // drops «No se puede deshacer.», since refusing is itself the confirmation.
    expect(screen.queryByText("Lucía recibirá este motivo en su app.")).toBeNull();
    expect(screen.queryByText(/no se puede deshacer/i)).toBeNull();
    expect(screen.queryByText(/^Ej\.:/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    expect(screen.getByText("Lucía podrá pedir otra pausa.")).toBeOnTheScreen();
    // E-D11 (344u): the reasons have no lines; the note stands between two.
    expect(screen.getByTestId("refuse-freeze-reasons")).not.toHaveStyle({ borderTopWidth: 1 });
    expect(screen.getByTestId("refuse-freeze-notice")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
      borderTopWidth: 1,
    });
    const send = screen.getByRole("button", { name: "Rechazar y avisar a Lucía" });
    expect(send).toBeDisabled();
    // E-D11a: the disabled button says the missing step as its label.
    expect(within(send).getByText("Elige un motivo")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Faltan días de aviso" }));
    await fireEvent.changeText(
      screen.getByLabelText("Mensaje para Lucía (opcional)"),
      "Necesitamos 48 h de aviso para pausar.",
    );
    // Audit SC-01 (E-D11, decision 10): enabled, it is the Destructivo outline.
    expect(screen.getByRole("button", { name: "Rechazar y avisar a Lucía" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#A04640",
    });
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar y avisar a Lucía" }));

    await waitFor(() =>
      expect(decisions).toEqual([
        {
          decision: "refused",
          refusalReason: "Faltan días de aviso. Necesitamos 48 h de aviso para pausar.",
        },
      ]),
    );
    expect(await screen.findByText("La clienta ya fue avisada.")).toBeOnTheScreen();
  });

  // Owner, 2026-12-22: with that reason she already had the plan's only one.
  it("does not promise another one when she already used hers", async () => {
    const { screen } = await openReview();
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar con un motivo" }));

    await fireEvent.press(await screen.findByRole("radio", { name: "Ya usó su pausa" }));
    expect(screen.queryByText("Lucía podrá pedir otra pausa.")).toBeNull();
    expect(screen.queryByTestId("refuse-freeze-notice")).toBeNull();

    await fireEvent.press(screen.getByRole("radio", { name: "Faltan días de aviso" }));
    expect(screen.getByText("Lucía podrá pedir otra pausa.")).toBeOnTheScreen();
  });

  it("asks for her message when the reason is «Otro motivo»", async () => {
    const { decisions, screen } = await openReview();

    await fireEvent.press(screen.getByRole("button", { name: "Rechazar con un motivo" }));
    await fireEvent.press(await screen.findByRole("radio", { name: "Otro motivo" }));
    expect(screen.getByRole("button", { name: "Rechazar y avisar a Lucía" })).toBeDisabled();
    // E-D11b: the missing message is the button's label.
    expect(screen.getByText("Escribe el motivo")).toBeOnTheScreen();

    // With «Otro motivo» her message is the reason, so it is no longer optional.
    await fireEvent.changeText(
      screen.getByLabelText("Mensaje para Lucía"),
      "  Tu plan ya terminó.  ",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar y avisar a Lucía" }));
    await waitFor(() =>
      expect(decisions).toEqual([{ decision: "refused", refusalReason: "Tu plan ya terminó." }]),
    );
  });

  it("goes back to the review with the header's back without deciding", async () => {
    const { decisions, screen } = await openReview();

    await fireEvent.press(screen.getByRole("button", { name: "Rechazar con un motivo" }));
    await screen.findByText("Rechazar pausa");
    await fireEvent.press(screen.getByTestId("back-bar"));

    expect(await screen.findByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
    expect(screen.getByTestId("freeze-review-card")).toBeOnTheScreen();
    expect(decisions).toEqual([]);
  });
});
