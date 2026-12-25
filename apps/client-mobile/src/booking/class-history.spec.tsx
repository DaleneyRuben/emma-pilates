import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher, staffPhotoRoute } from "../test-support";

jest.setTimeout(20_000);

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "REF-LUCIA",
};

const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
  },
};

const history = [
  {
    bookingId: "booking-3",
    sessionId: "session-3",
    classTypeName: "Mat Pilates",
    trainerName: "Daniela Ortiz",
    trainerPhoto: { imageAssetId: "asset-daniela" },
    branchName: "Urubó",
    startsAt: "2026-09-05T13:00:00.000Z",
    endsAt: "2026-09-05T13:50:00.000Z",
  },
  {
    bookingId: "booking-2",
    sessionId: "session-2",
    classTypeName: "Reformer Pilates",
    trainerName: "Emma Vargas",
    trainerPhoto: null,
    branchName: "Centro",
    startsAt: "2026-08-26T11:00:00.000Z",
    endsAt: "2026-08-26T11:50:00.000Z",
  },
  {
    bookingId: "booking-1",
    sessionId: "session-1",
    classTypeName: "Reformer Pilates",
    trainerName: "Emma Vargas",
    trainerPhoto: null,
    branchName: "Centro",
    startsAt: "2026-08-19T11:00:00.000Z",
    endsAt: "2026-08-19T11:50:00.000Z",
  },
];

async function openHistory(entries: unknown[]) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(active),
    "/api/v1/bookings": () => jsonResponse([]),
    "/api/v1/bookings/history?includeAbsences=true": () => jsonResponse(entries),
    ...staffPhotoRoute("asset-daniela"),
  });
  const screen = Object.assign(await render(<App runtime={createClientRuntime(fetcher)} />), {
    fetcher,
  });

  await waitFor(
    () => {
      expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));
  await waitFor(
    () => {
      expect(screen.getByRole("tab", { name: "Historial" })).toBeOnTheScreen();
    },
    { timeout: 5_000 },
  );
  // Walkthrough n.º 8: the history is the second tab of Mis reservas.
  await fireEvent.press(screen.getByRole("tab", { name: "Historial" }));
  await waitFor(() => {
    expect(screen.getByRole("tab", { name: "Historial" })).toBeSelected();
  });

  return screen;
}

describe("Client Class History", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("groups attended classes by month, newest first", async () => {
    const screen = await openHistory(history);

    await waitFor(() => {
      expect(screen.getByText("Septiembre 2026")).toBeOnTheScreen();
    });
    expect(screen.getByText("Agosto 2026")).toBeOnTheScreen();
    expect(screen.getByText("Mat Pilates")).toBeOnTheScreen();
    expect(screen.getAllByText("Reformer Pilates")).toHaveLength(2);
    expect(screen.getByText("Daniela Ortiz · Urubó")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Sábado 5 de septiembre, 09:00, Mat Pilates, Daniela Ortiz · Urubó"),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).not.toBeOnTheScreen();
  });

  // The owner's pick C: each row names its trainer without a face.
  it("names each row's trainer without her photo or initials", async () => {
    const screen = await openHistory(history);

    await waitFor(() => {
      expect(screen.getByText("Daniela Ortiz · Urubó")).toBeOnTheScreen();
    });
    expect(screen.queryByLabelText("Foto de Daniela Ortiz")).toBeNull();
    expect(screen.queryByText("EV")).toBeNull();
    expect(screen.fetcher).not.toHaveBeenCalledWith(
      "/api/v1/staff-photos/asset-daniela?variant=thumbnail",
    );
  });

  // Rosa Emma (C05d): the summary is the 600 hero and each month a white card.
  it("draws each class as a row with its date line, under the summary hero and month cards", async () => {
    const screen = await openHistory(history);

    await waitFor(() => {
      expect(screen.getByText("Has asistido a")).toBeOnTheScreen();
    });
    // Audit CD-04 (C05d): the hero count is `titulo-seccion`, Lora 24.
    expect(screen.getByText("3 clases desde agosto")).toHaveStyle(textVariants["titulo-seccion"]);
    expect(screen.getByText("2 clases")).toBeOnTheScreen();
    // Audit CD-02 (C05d): the row's date line in `titulo-lista`, with the hour.
    expect(screen.getByText(/^sáb 5 sept · \d\d:\d\d$/)).toHaveStyle(
      textVariants["titulo-seccion"],
    );

    const rows = screen.getAllByTestId("class-history-row");
    expect(rows).toHaveLength(3);
    expect(StyleSheet.flatten(rows[0].props.style)).not.toHaveProperty("backgroundColor");
    expect(StyleSheet.flatten(rows[1].props.style)).toMatchObject({
      borderBottomColor: "#DABDB8",
      borderBottomWidth: 1,
    });
    // Audit CD-03 (C05d): the month's serif title stands above its card.
    expect(screen.getByRole("header", { name: "Septiembre 2026" })).toHaveStyle(
      textVariants["titulo-seccion"],
    );
    expect(screen.getAllByTestId("class-history-card")).toHaveLength(2);
  });

  it("shows the empty history without a button", async () => {
    const screen = await openHistory([]);

    await waitFor(() => {
      // Redesign (kit `states.cjs`): a state stands on the ground with a serif `titulo-bloque` title.
      expect(screen.getByText("Todavía no tomaste clases")).toHaveStyle(
        textVariants["titulo-seccion"],
      );
    });
    // Audit (C05h): the board's cobra drawing, not a small icon.
    expect(
      screen.getAllByTestId(/-illustration$/, { includeHiddenElements: true }),
    ).not.toHaveLength(0);
    expect(
      screen.queryByTestId("empty-state-icon-clock", { includeHiddenElements: true }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
  });

  // Item 11 (owner, option A): her no-shows in their place, so she sees where her classes went.
  it("lists a no-show with «No asististe» and counts it apart", async () => {
    const missed = { ...history[1], bookingId: "booking-missed", outcome: "absent" };
    const screen = await openHistory([history[0], missed, history[2]]);

    await waitFor(() => {
      expect(screen.getByText("No asististe")).toBeOnTheScreen();
    });
    expect(
      screen.getByText("Las faltas también descuentan una clase de tu plan."),
    ).toBeOnTheScreen();
    expect(screen.getByText("2 clases desde agosto")).toBeOnTheScreen();
    expect(screen.getByLabelText(/, no asististe$/)).toBeOnTheScreen();
  });
});
