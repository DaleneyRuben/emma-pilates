import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { AppState, type AppStateStatus, Linking } from "react-native";

import App from "../../App";
import { assistantRoutes, overview } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { contactAlert, loggedContact } from "../test-support/usability-fixtures";

jest.setTimeout(20_000);

jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

// K08: the banner waits for the app to come back from WhatsApp or the call.
const appStateListeners = new Set<(state: AppStateStatus) => void>();
jest.spyOn(AppState, "addEventListener").mockImplementation((type, listener) => {
  const heard = listener as (state: AppStateStatus) => void;
  if (type === "change") appStateListeners.add(heard);
  return {
    remove: () => appStateListeners.delete(heard),
  } as unknown as ReturnType<typeof AppState.addEventListener>;
});
const appGoes = async (state: AppStateStatus) => {
  await act(async () => {
    appStateListeners.forEach((listener) => listener(state));
  });
};

const carolina = {
  id: "staff-carolina",
  name: "Carolina Rivas",
  email: "carolina.rivas@example.com",
  phone: null,
  role: "coordinator",
  branches: [],
};

const carla = contactAlert({
  clientId: "client-carla",
  name: "Carla Mendoza",
  phone: "+591 70077007",
  startedOn: "2026-11-10",
});
const gabriela = contactAlert({
  clientId: "client-gabriela",
  name: "Gabriela Rojas",
  phone: "+591 70022002",
  reasons: [],
  planReasons: ["plan_ends_within_5_days"],
  planEndsOn: "2026-12-01",
});
const paola = contactAlert({
  clientId: "client-paola",
  name: "Paola Quiroga",
  phone: "+591 70033003",
  reasons: [],
  planReasons: ["plan_expired_not_renewed"],
  planEndsOn: "2026-11-18",
});
const rocio = contactAlert({
  clientId: "client-rocio",
  name: "Rocío Vargas",
  phone: null,
  startedOn: "2026-11-12",
});
const jimena = contactAlert({
  clientId: "client-jimena",
  name: "Jimena Rocha",
  phone: "7012345",
  startedOn: "2026-11-14",
});

const carlaMessage =
  "Hola, Carla. Soy Carolina, de Emma Pilates Studio. ¿Te ayudo a encontrar un horario esta semana?";

const list = (items: (typeof carla)[]) => jsonResponse({ items, totalItems: items.length });

const coordinatorRoutes = (extra: Parameters<typeof routeFetcher>[0] = {}) => ({
  ...assistantRoutes(),
  "/api/v1/staff-members/current": () => jsonResponse(carolina),
  "/api/v1/administrator/contact-alerts": () => list([paola, carla, gabriela]),
  "/api/v1/administrator/clients/client-carla/contacts": () => jsonResponse({ items: [] }),
  ...extra,
});

async function openContactList(routes = coordinatorRoutes()) {
  const fetcher = routeFetcher(routes);
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
  // E-K06: Para contactar opens from her Inicio («Ver todas»).
  await fireEvent.press(await screen.findByRole("button", { name: "Ver todas" }));
  await waitFor(() => {
    expect(screen.getByRole("header", { name: "Para contactar" })).toBeOnTheScreen();
  });
  return { screen, fetcher };
}

describe("E-K01 Para contactar", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(Linking.openURL).mockClear();
    appStateListeners.clear();
  });

  it("lists one line per Client, most urgent first, under «‹ Inicio»", async () => {
    const { screen } = await openContactList();

    expect(screen.getByRole("button", { name: /Inicio/ })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Seguimiento · 3" })).toBeOnTheScreen();
    // E-K01, E-K01T: an inner screen that keeps the ground's branch.
    expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^contact-row-/).map((row) => row.props.testID as string)).toEqual(
      ["contact-row-client-gabriela", "contact-row-client-carla", "contact-row-client-paola"],
    );
    expect(screen.getByText("Vence el mar 1 dic")).toBeOnTheScreen();
    expect(screen.getByText("Nueva · 7 días sin reservar")).toBeOnTheScreen();
    expect(screen.getByText("Venció el mié 18 nov")).toBeOnTheScreen();

    // No intro note, no start date, no WhatsApp in the rows, no money.
    expect(screen.queryByText(/Clientas nuevas que conviene escribir/)).toBeNull();
    expect(screen.queryByText(/Empezó el/)).toBeNull();
    expect(screen.queryByRole("button", { name: /WhatsApp/ })).toBeNull();
    expect(screen.queryByText(/Bs/)).toBeNull();
  });

  // E-K02: her name › opens the ficha; WhatsApp and the phone button.
  // STA-040: on a narrow phone the third list shows past the margin.
  it("slides the three lists to the screen's sides", async () => {
    const { screen } = await openContactList();

    expect(screen.getByLabelText("Qué lista ver")).toHaveStyle({ marginHorizontal: -16 });
  });

  it("opens her sheet with WhatsApp and «Llamar», and her name opens the ficha", async () => {
    const { screen } = await openContactList(
      coordinatorRoutes({
        "/api/v1/assistant/clients/client-carla": () =>
          jsonResponse({
            ...overview,
            client: { ...overview.client, id: "client-carla", name: "Carla Mendoza" },
          }),
      }),
    );
    await fireEvent.press(screen.getByTestId("contact-row-client-carla"));

    const sheet = within(await screen.findByTestId("contact-sheet"));
    expect(sheet.getByText("Nueva · 7 días sin reservar")).toBeOnTheScreen();
    expect(sheet.queryByText("Por qué está aquí")).toBeNull();
    expect(sheet.queryByRole("button", { name: "Marcar contactada" })).toBeNull();
    expect(sheet.queryByRole("button", { name: "Anotar contacto" })).toBeNull();

    await fireEvent.press(sheet.getByRole("button", { name: "Llamar a Carla Mendoza" }));
    expect(Linking.openURL).toHaveBeenCalledWith("tel:+59170077007");
    // Leaving for the call closes the sheet; K08 waits for her return.
    await waitFor(() => expect(screen.queryByTestId("contact-sheet")).toBeNull());

    await fireEvent.press(screen.getByTestId("contact-row-client-carla"));
    const again = within(await screen.findByTestId("contact-sheet"));
    await fireEvent.press(again.getByRole("button", { name: "Ver la ficha de Carla Mendoza" }));
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Carla Mendoza" })).toBeOnTheScreen();
    });
  });

  // E-K03: no phone; OQ-19 (a) «Anotar contacto» stays.
  it("tells her to talk in the studio when there is no phone", async () => {
    const { screen } = await openContactList(
      coordinatorRoutes({
        "/api/v1/administrator/contact-alerts": () => list([rocio]),
      }),
    );
    await fireEvent.press(screen.getByTestId("contact-row-client-rocio"));

    const sheet = within(await screen.findByTestId("contact-sheet"));
    expect(sheet.getByText("Sin teléfono")).toBeOnTheScreen();
    expect(sheet.getByText("Háblale en el estudio.")).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: /^WhatsApp a / })).toBeNull();
    expect(sheet.getByRole("button", { name: "Anotar contacto" })).toBeOnTheScreen();
  });

  // E-K03a: an incomplete number, and «Anotar contacto» opens K07.
  it("names an incomplete number and logs a contact from the sheet", async () => {
    const { screen } = await openContactList(
      coordinatorRoutes({
        "/api/v1/administrator/contact-alerts": () => list([jimena]),
      }),
    );
    await fireEvent.press(screen.getByTestId("contact-row-client-jimena"));

    const sheet = within(await screen.findByTestId("contact-sheet"));
    expect(sheet.getByText("Celular 7012345 incompleto: háblale en el estudio.")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Anotar contacto" }));
    const logSheet = within(await screen.findByTestId("log-contact-sheet"));
    expect(logSheet.getByText("Jimena Rocha")).toBeOnTheScreen();
  });

  // E-K08 → K07 → K04: back from WhatsApp, «Anotar», «Guardar», «Deshacer».
  it("offers to log the contact after WhatsApp, logs it and undoes it", async () => {
    let items = [carla, gabriela];
    const logged = jest.fn();
    const undone = jest.fn();
    const { screen } = await openContactList(
      coordinatorRoutes({
        "/api/v1/administrator/contact-alerts": () => list(items),
        "POST /api/v1/administrator/clients/client-carla/contacts": (init) => {
          logged(JSON.parse(String(init?.body)));
          items = [gabriela];
          return jsonResponse(
            loggedContact({ contactId: "contact-9", outcome: "will_renew" }),
            201,
          );
        },
        "DELETE /api/v1/administrator/clients/client-carla/contacts/contact-9": () => {
          undone();
          items = [carla, gabriela];
          return new Response(null, { status: 204 });
        },
      }),
    );

    await fireEvent.press(screen.getByTestId("contact-row-client-carla"));
    const sheet = within(await screen.findByTestId("contact-sheet"));
    // The message as it will be sent, signed by who is signed in.
    expect(await sheet.findByText(carlaMessage)).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));
    expect(Linking.openURL).toHaveBeenCalledWith(
      `https://wa.me/59170077007?text=${encodeURIComponent(carlaMessage)}`,
    );

    await appGoes("background");
    await appGoes("active");
    expect(await screen.findByText("¿Anotar el contacto con Carla?")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Anotar" }));

    const logSheet = within(await screen.findByTestId("log-contact-sheet"));
    expect(logSheet.getByText("Carla Mendoza · 🇧🇴 +591 70077007")).toBeOnTheScreen();
    await fireEvent.press(logSheet.getByRole("radio", { name: "Va a renovar" }));
    await fireEvent.press(logSheet.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Contacto anotado · Va a renovar")).toBeOnTheScreen();
    expect(logged).toHaveBeenCalledWith({ outcome: "will_renew" });
    await waitFor(() => {
      expect(screen.queryByTestId("contact-row-client-carla")).toBeNull();
    });

    await fireEvent.press(screen.getByRole("button", { name: "Deshacer" }));
    await waitFor(() => {
      expect(screen.getByTestId("contact-row-client-carla")).toBeOnTheScreen();
    });
    expect(undone).toHaveBeenCalledTimes(1);
  });

  it("offers to renew a plan that ended", async () => {
    const { screen } = await openContactList();
    await fireEvent.press(screen.getByTestId("contact-row-client-paola"));
    const sheet = within(await screen.findByTestId("contact-sheet"));
    const message =
      "Hola, Paola. Soy Carolina, de Emma Pilates Studio. Tu plan venció el mié 18 nov. ¿Te ayudo a renovarlo?";
    expect(await sheet.findByText(message)).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));
    expect(Linking.openURL).toHaveBeenLastCalledWith(
      `https://wa.me/59170033003?text=${encodeURIComponent(message)}`,
    );
  });

  it("opens WhatsApp empty for a plan that ended when she does not want promotions", async () => {
    const { screen } = await openContactList(
      coordinatorRoutes({
        "/api/v1/administrator/contact-alerts": () => list([{ ...paola, promotionsRefused: true }]),
      }),
    );
    await fireEvent.press(screen.getByTestId("contact-row-client-paola"));
    const sheet = within(await screen.findByTestId("contact-sheet"));
    expect(sheet.queryByText("El mensaje ya va escrito")).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));
    expect(Linking.openURL).toHaveBeenLastCalledWith("https://wa.me/59170033003");
  });

  it("shows no banner when she never left the app", async () => {
    const { screen } = await openContactList();
    await fireEvent.press(screen.getByTestId("contact-row-client-carla"));
    const sheet = within(await screen.findByTestId("contact-sheet"));
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));
    await appGoes("active");
    expect(screen.queryByText("¿Anotar el contacto con Carla?")).toBeNull();
  });

  // E-K05: the drawing, one sentence and the next step; no note.
  it("shows the empty state", async () => {
    // E-K06a: an empty Inicio has no «Ver todas», so the list empties once open.
    let calls = 0;
    const { screen } = await openContactList(
      coordinatorRoutes({
        "/api/v1/administrator/contact-alerts": () => list((calls += 1) === 1 ? [carla] : []),
      }),
    );

    expect(await screen.findByText("Nadie para contactar")).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-illustration")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Buscar una clienta" })).toBeOnTheScreen();
    expect(screen.queryByText(/Aquí aparecen/)).toBeNull();
  });
});
