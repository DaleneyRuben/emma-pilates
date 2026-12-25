import type { FirstClassItemDto } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { AppState, type AppStateStatus, Linking } from "react-native";

import App from "../../../App";
import { homeRoutes } from "../../administrator/salaries/salaries-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import {
  contactAlert,
  firstClassItem,
  firstClassList,
  staffMember,
} from "../../test-support/usability-fixtures";

jest.setTimeout(20_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const appStateListeners = new Set<(state: AppStateStatus) => void>();
jest.spyOn(AppState, "addEventListener").mockImplementation((type, listener) => {
  const heard = listener as (state: AppStateStatus) => void;
  if (type === "change") appStateListeners.add(heard);
  return { remove: () => appStateListeners.delete(heard) } as unknown as ReturnType<
    typeof AppState.addEventListener
  >;
});
const comeBack = async () => {
  for (const state of ["background", "active"] as const) {
    await act(async () => appStateListeners.forEach((listener) => listener(state)));
  }
};

const abril = firstClassItem();
const noelia = firstClassItem({
  attended: true,
  classTypeName: "Mat",
  clientId: "client-noelia",
  hostName: null,
  name: "Noelia Franco",
  origin: "single_class",
  phone: "+591 70000034",
  startsAt: "2026-11-21T14:00:00.000Z",
  trainerName: "Lorena Choque",
});
const tatiana = firstClassItem({
  attended: true,
  clientId: "client-tatiana",
  name: "Tatiana Rocha",
  phone: null,
  startsAt: "2026-11-19T14:00:00.000Z",
});
const path = "/api/v1/administrator/first-class";
type Routes = Parameters<typeof routeFetcher>[0];

// A little server: a logged contact takes her off the list, undoing brings her back.
function studio(people: FirstClassItemDto[], extra: Routes = {}): Routes {
  let items = people;
  const routes: Routes = {
    "/api/v1/administrator/contact-alerts": () =>
      jsonResponse({ items: [contactAlert()], totalItems: 1 }),
    "/api/v1/administrator/unfinished-purchases": () => jsonResponse({ items: [], totalItems: 0 }),
    [path]: () => jsonResponse(firstClassList(items)),
  };
  for (const person of people) {
    const contacts = `/api/v1/administrator/clients/${person.clientId}/contacts`;
    routes[`POST ${contacts}`] = () => {
      items = items.filter((item) => item !== person);
      return jsonResponse(
        {
          contactId: "contact-1",
          contactedAt: "2026-11-27T14:00:00.000Z",
          contactedByName: null,
          note: null,
          outcome: "no_answer",
        },
        201,
      );
    };
    routes[`DELETE ${contacts}/contact-1`] = () => {
      items = people;
      return new Response(null, { status: 204 });
    };
  }
  return { ...routes, ...extra };
}

async function openInicio(routes: Routes) {
  const fetcher = routeFetcher(
    homeRoutes({
      "/api/v1/staff-members/current": () => jsonResponse(staffMember("coordinator", "Carolina")),
      ...routes,
    }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
  return { fetcher, screen };
}

async function openList(people: FirstClassItemDto[], extra: Routes = {}) {
  const { fetcher, screen } = await openInicio(studio(people, extra));
  await fireEvent.press(await screen.findByRole("button", { name: "Ver todas" }));
  await fireEvent.press(await screen.findByRole("tab", { name: /^Primera clase/ }));
  return { fetcher, screen };
}

describe("«Primera clase» in the staff app", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(Linking.openURL).mockClear();
    appStateListeners.clear();
  });

  it("counts in Inicio and on the tab, and opens her sheet there", async () => {
    const { screen } = await openInicio(studio([abril, noelia]));

    expect(await screen.findByText("Para contactar · 3")).toBeOnTheScreen();
    const badge = screen.getByTestId("contact-list-count", { includeHiddenElements: true });
    expect(within(badge).getByText("3", { includeHiddenElements: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("first-class-client-abril"));

    expect(await screen.findByTestId("first-class-sheet")).toBeOnTheScreen();
  });

  it("shows the month and both groups", async () => {
    const { screen } = await openList([abril, noelia, tatiana]);

    expect(screen.getByRole("tab", { name: "Primera clase · 3" })).toBeSelected();
    expect(screen.getByText(/^Primeras clases de /)).toBeOnTheScreen();
    expect(screen.getByLabelText("6 vinieron")).toBeOnTheScreen();
    expect(screen.getByLabelText("3 compraron un plan")).toBeOnTheScreen();
    expect(screen.getByLabelText("3 sin plan todavía")).toBeOnTheScreen();
    expect(screen.getByText("Faltaron a su primera clase · 1")).toBeOnTheScreen();
    expect(screen.getByText("Faltó el jue 26 nov · Invitada")).toBeOnTheScreen();
    expect(screen.getByText("Vinieron y no compraron un plan · 2")).toBeOnTheScreen();
    expect(screen.getByText("Vino el sáb 21 nov · Clase suelta")).toBeOnTheScreen();
  });

  it("writes to her, logs the contact on the way back, and can undo it", async () => {
    const { fetcher, screen } = await openList([abril, noelia]);
    await fireEvent.press(screen.getByTestId("first-class-client-noelia"));
    const sheet = within(await screen.findByTestId("first-class-sheet"));
    const message =
      "Hola, Noelia. ¿Cómo te sentiste en tu primera clase? Si quieres seguir, te cuento los planes.";
    expect(sheet.getByText("Vino el sáb 21 nov · Mat con Lorena Choque")).toBeOnTheScreen();
    expect(sheet.getByText("El mensaje ya va escrito")).toBeOnTheScreen();
    expect(sheet.getByText(message)).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));

    expect(Linking.openURL).toHaveBeenCalledWith(
      `https://wa.me/59170000034?text=${encodeURIComponent(message)}`,
    );
    await comeBack();
    await fireEvent.press(await screen.findByRole("button", { name: "Anotar" }));
    await fireEvent.press(await screen.findByRole("radio", { name: "No respondió" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Contacto anotado · No respondió")).toBeOnTheScreen();
    expect(await screen.findByRole("tab", { name: "Primera clase · 1" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Deshacer" }));

    expect(await screen.findByRole("tab", { name: "Primera clase · 2" })).toBeOnTheScreen();
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/administrator/clients/client-noelia/contacts/contact-1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("calls her without a message", async () => {
    const { screen } = await openList([abril]);
    await fireEvent.press(screen.getByTestId("first-class-client-abril"));
    await fireEvent.press(await screen.findByRole("button", { name: "Llamar a Abril Salinas" }));

    expect(Linking.openURL).toHaveBeenCalledWith("tel:+59170000031");
  });

  it("logs who has no phone from her sheet", async () => {
    const { screen } = await openList([tatiana]);
    await fireEvent.press(screen.getByTestId("first-class-client-tatiana"));
    const sheet = within(await screen.findByTestId("first-class-sheet"));

    expect(sheet.getByText("Sin teléfono")).toBeOnTheScreen();
    expect(sheet.queryByText("El mensaje ya va escrito")).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: "Anotar contacto" }));
    expect(await screen.findByRole("radio", { name: "Respondió" })).toBeOnTheScreen();
  });

  it("keeps the month when nobody waits", async () => {
    const { screen } = await openList([]);

    expect(screen.getByLabelText("6 vinieron")).toBeOnTheScreen();
    expect(screen.getByText("Nadie para contactar")).toBeOnTheScreen();
  });

  it("offers to try again when the list does not load", async () => {
    const { screen } = await openList([], {
      [path]: () => jsonResponse({ code: "service_unavailable" }, 503),
    });

    expect(await screen.findByText("No pudimos cargar la lista.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });
});
