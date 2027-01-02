import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { actionsShown, typeOverActions } from "../ui/keyboard-test-support";

jest.setTimeout(30_000);

const feedbackId = "44444444-4444-4444-8444-444444444444";
const comment = {
  id: feedbackId,
  app: "client",
  role: "client",
  type: "problem",
  text: "No encuentro dónde ver mi lista de espera desde Inicio. Tengo que entrar a Mis reservas cada vez.",
  appVersion: "1.1.0",
  appBuild: "12",
  platform: "ios",
  osVersion: "26.2",
  status: "new",
  changeNote: null,
  senderEmail: "ana@example.com",
  senderName: "Ana Pérez",
  senderClientId: "c1000000-0000-4000-8000-000000000001",
  senderGender: null,
  createdAt: "2026-11-26T15:20:00.000Z",
  triagedAt: null,
};
const pageOf = (items: unknown[], totalItems = items.length) => ({
  items,
  page: 1,
  pageSize: 50,
  totalItems,
  newCount: 19,
  reviewedCount: 3,
  resolvedCount: 7,
});

const staffMember = (role: string) =>
  jsonResponse({
    id: "staff-1",
    name: "Ana Torres",
    email: "ana.torres@example.com",
    phone: null,
    role,
    branches: [],
  });

// What somebody else changed since the first read.
let meanwhile: Partial<Record<keyof typeof comment, string>> = {};

async function openComments(triageStatus = 200, pages?: (page: number) => Response) {
  const lists: string[] = [];
  const triaged: unknown[] = [];
  const routes = routeFetcher({
    "/api/v1/staff-members/current": () => staffMember("administrator"),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    [`/api/v1/administrator/feedback/${feedbackId}`]: () =>
      jsonResponse(
        triaged.length > 0 && triageStatus === 200
          ? { ...comment, status: "reviewed" }
          : { ...comment, ...meanwhile },
      ),
    [`POST /api/v1/administrator/feedback/${feedbackId}/triage`]: (init) => {
      triaged.push(JSON.parse(String(init?.body)));
      return triageStatus === 200
        ? jsonResponse({ ...comment, status: "reviewed" })
        : jsonResponse({ code: "invalid_request" }, triageStatus);
    },
  });
  // The list answers by its query: four comments once filtered by type.
  const fetcher = jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = typeof input === "string" ? input : input.toString();
    if (path.startsWith("/api/v1/administrator/feedback?")) {
      lists.push(path);
      if (path.includes("status=resolved")) return Promise.resolve(jsonResponse(pageOf([], 0)));
      if (pages !== undefined) {
        return Promise.resolve(pages(Number(/page=(\d+)/.exec(path)?.[1])));
      }
      return Promise.resolve(
        jsonResponse(pageOf([comment], path.includes("type=problem") ? 4 : 19)),
      );
    }
    return routes(input, init);
  }) as unknown as typeof globalThis.fetch;
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await fireEvent.press(await screen.findByRole("button", { name: "Comentarios de clientas" }));
  await waitFor(() => expect(screen.getAllByText("Ana Pérez").length).toBeGreaterThan(0));
  return { lists, screen, triaged };
}

// Walkthrough n.º 11 (E-F18, E-F25, E-F26, E-F19): the Administrator reads and
// triages comments from the Staff app, like the admin web.
describe("Comentarios in the Staff app", () => {
  afterEach(async () => {
    meanwhile = {};
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows «Guardar» over the keyboard while the note is written (5-09)", async () => {
    const { screen } = await openComments();
    await fireEvent.press(screen.getByText(comment.text));

    const form = await screen.findByTestId("comment-form-scroll");
    expect(await typeOverActions(form, "comment-footer")).toBe(actionsShown);
    jest.restoreAllMocks();
  });

  it("lists the new comments with who sent them, from where, and the text", async () => {
    const { lists, screen } = await openComments();

    expect(screen.getByRole("tab", { name: "Nuevos · 19" })).toBeOnTheScreen();
    // E-F18 (owner, F25): the tab says the count; no line repeats it.
    expect(screen.queryByText("19 comentarios")).toBeNull();
    expect(screen.getByText("Problema · App de clientas")).toBeOnTheScreen();
    expect(screen.getByText(comment.text)).toBeOnTheScreen();
    expect(lists.at(-1)).toContain("status=new");

    await fireEvent.press(screen.getByRole("tab", { name: "Revisados" }));
    await waitFor(() => expect(lists.at(-1)).toContain("status=reviewed"));
  });

  it("draws an empty tab with the side figure", async () => {
    const { screen } = await openComments();

    await fireEvent.press(screen.getByRole("tab", { name: /^Resueltos/ }));
    expect(await screen.findByText("No hay comentarios aquí.")).toBeOnTheScreen();
    // Board E-F18a: the side drawing in the 148 pt white disc, not a glyph.
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 168, width: 240 });
    // E-F18a: the title alone.
    expect(screen.queryByText("Cuando llegue un comentario, lo verás aquí.")).toBeNull();
  });

  it("filters by type and app with one removable chip", async () => {
    const { lists, screen } = await openComments();

    await fireEvent.press(screen.getByRole("button", { name: "Filtrar" }));
    expect(await screen.findByText("Filtrar comentarios")).toBeOnTheScreen();
    // E-F25: the sheet closes on its X, as every sheet does.
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Problema" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Clientas" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver 4 comentarios" }));

    await waitFor(() => expect(lists.at(-1)).toContain("type=problem"));
    expect(lists.at(-1)).toContain("app=client");
    expect(screen.getByRole("button", { name: "Filtrar · 2" })).toBeOnTheScreen();
    expect(screen.getByText("Problema · Clientas")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Quitar filtro" }));
    await waitFor(() => expect(lists.at(-1)).not.toContain("type="));
    expect(screen.getByRole("button", { name: "Filtrar" })).toBeOnTheScreen();
  });

  it("opens a comment and marks it reviewed with an internal note", async () => {
    const { screen, triaged } = await openComments();

    await fireEvent.press(screen.getByRole("button", { name: /^Ana Pérez/ }));

    expect(await screen.findByText("Clienta")).toBeOnTheScreen();
    // STA-026: the email whole on its own line.
    expect(screen.getByText("ana@example.com")).toBeOnTheScreen();
    expect(screen.getByText("App de clientas · 1.1.0 · iOS 26.2")).toBeOnTheScreen();
    // Audit SE-22 (E-F19): each fact stacks its label over its value, left-aligned.
    expect(screen.getByTestId("comment-fact-sent")).toHaveStyle({
      flexDirection: "column",
      gap: 2,
    });
    expect(screen.getByTestId("comment-sent-at")).not.toHaveStyle({ textAlign: "right" });
    expect(screen.getByTestId("comment-sent-at")).not.toHaveProp("numberOfLines");
    expect(screen.queryByTestId("comment-fact-hairline")).toBeNull();
    // E-F19: no «Ej.:» placeholder in «Qué cambiamos».
    expect(screen.getByLabelText("Qué cambiamos")).not.toHaveProp("placeholder");
    // E-F19, E-F18T: a tall note of several lines.
    expect(screen.getByLabelText("Qué cambiamos")).toHaveProp("multiline", true);
    expect(screen.getByLabelText("Qué cambiamos")).toHaveStyle({ minHeight: 112 });
    await fireEvent.press(screen.getByRole("tab", { name: "Revisado" }));
    await fireEvent.changeText(
      screen.getByLabelText("Qué cambiamos"),
      "Arreglamos la lista en la 1.1.1.",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(triaged).toEqual([
        { status: "reviewed", changeNote: "Arreglamos la lista en la 1.1.1." },
      ]),
    );
    // Audit 2-184: reading the comment again does not take the notice away.
    expect(await screen.findByText("Comentario guardado")).toBeOnTheScreen();
    await act(async () => await new Promise((resolve) => setTimeout(resolve, 100)));
    expect(screen.getByText("Comentario guardado")).toBeOnTheScreen();
  });

  it("follows what somebody else saved while nothing was edited here", async () => {
    const { screen, triaged } = await openComments();
    await fireEvent.press(screen.getByRole("button", { name: /^Ana Pérez/ }));
    expect(await screen.findByRole("tab", { name: "Nuevo" })).toBeSelected();
    await fireEvent.press(screen.getAllByRole("button", { name: /^(Volver|Comentarios)/ }).at(-1)!);

    meanwhile = { status: "resolved", changeNote: "Ya está en la 1.1.1." };
    await fireEvent.press(await screen.findByRole("button", { name: /^Ana Pérez/ }));
    await waitFor(() => expect(screen.getByRole("tab", { name: "Resuelto" })).toBeSelected());
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(triaged).toEqual([{ status: "resolved", changeNote: "Ya está en la 1.1.1." }]),
    );
  });

  // Audit SE-21 (E-F19): the sender's initials white on a 40 pt rosa 600 disc,
  // and the type a 24 pt tag with 8 pt corners.
  it("draws the sender's disc filled and the type as a square-cornered tag", async () => {
    const { screen } = await openComments();

    await fireEvent.press(screen.getByRole("button", { name: /^Ana Pérez/ }));

    const sender = within(await screen.findByTestId("comment-sender"));
    expect(sender.queryByTestId("avatar-circle")).toBeNull();
    expect(sender.getByText("AP")).toHaveStyle({ color: "#4A4A4A", fontSize: 14 });
    expect(sender.getByTestId("comment-type")).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 8,
      height: 24,
      paddingHorizontal: 8,
    });
  });

  // E-F19: «Guardar» stays on a fixed white footer panel, out of the scroll.
  it("keeps «Guardar» on the comment's fixed footer panel", async () => {
    const { screen } = await openComments();

    await fireEvent.press(screen.getByRole("button", { name: /^Ana Pérez/ }));

    const footer = within(await screen.findByTestId("comment-footer"));
    expect(footer.getByRole("button", { name: "Guardar" })).toBeOnTheScreen();
    expect(footer.queryByText("Qué cambiamos")).toBeNull();
  });

  // Review: a refused save is not «Comentario guardado».
  it("does not say saved when the server refuses the triage", async () => {
    const { screen, triaged } = await openComments(400);

    await fireEvent.press(screen.getByRole("button", { name: /^Ana Pérez/ }));
    await fireEvent.press(await screen.findByRole("tab", { name: "Revisado" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(triaged).toHaveLength(1));
    expect(await screen.findByText(/No pudimos guardar/)).toBeOnTheScreen();
    expect(screen.queryByText("Comentario guardado")).toBeNull();
  });

  // Review: past the first 50 the list offers the rest.
  // Audit 2-182: page by page, since the server answers 100 at most in one.
  it("adds the next comments under the ones it shows, past the first 100", async () => {
    const itemsOf = (page: number) =>
      Array.from({ length: page === 3 ? 20 : 50 }, (_, index) => ({
        ...comment,
        id: `comment-${page}-${index}`,
        text: `Comentario ${(page - 1) * 50 + index + 1}`,
      }));
    let fail = false;
    const { lists, screen } = await openComments(200, (page) =>
      fail && page === 3
        ? jsonResponse({ code: "internal", status: 500 }, 500)
        : jsonResponse(pageOf(itemsOf(page), 120)),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Ver más comentarios" }));
    expect(await screen.findByText("Comentario 100")).toBeOnTheScreen();
    fail = true;
    await fireEvent.press(screen.getByRole("button", { name: "Ver más comentarios" }));

    // What was read stays; only the next page is asked for again.
    expect(await screen.findByText("No pudimos cargar los comentarios.")).toBeOnTheScreen();
    expect(screen.getByText("Comentario 1")).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Comentario 120")).toBeOnTheScreen();
    expect(screen.getByText("Comentario 1")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver más comentarios" })).toBeNull();
    expect(lists.every((path) => path.includes("pageSize=50"))).toBe(true);
  });

  it("keeps Comentarios out of a Trainer's Perfil", async () => {
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () => staffMember("trainer"),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "trainer")} />);
    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await screen.findByRole("button", { name: "Envíanos tu opinión" });

    expect(screen.queryByRole("button", { name: "Comentarios de clientas" })).not.toBeOnTheScreen();
  });

  // Audit E1 (decision 7, F18T): on a tablet the chosen comment stands beside the list.
  it("shows the first comment beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openComments();

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByText(comment.text)).toBeOnTheScreen());
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Ana Pérez,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    jest.restoreAllMocks();
  });
});
