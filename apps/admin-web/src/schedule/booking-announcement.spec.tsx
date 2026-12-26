import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";
import {
  bookingAnnouncementHandler,
  bookingAnnouncementPath,
  noAnnouncement,
  studioRules,
  studioRulesHandler,
} from "../test/studio-settings-fixtures";
import { useNarrowViewport } from "../test/viewport";

const waiting = {
  ...noAnnouncement,
  openingDate: "2027-01-18",
  firstWeekClasses: 21,
  buyers: 14,
};
const announcedAt = "2027-01-15T14:20:00.000Z";
const buyer = (name: string, phone: string | null) => ({
  clientId: name,
  name,
  photo: null,
  phone,
});
const unreached = [
  buyer("Carla Mendoza", "+591 70711001"),
  buyer("Rosa Salinas", "+591 70712002"),
  buyer("Lucía Fernández", "7001"),
];
const press = "Avisar que ya pueden reservar";
const band = () => screen.findByRole("region", { name: "Aviso de apertura" });
const heading = () =>
  screen.findByRole("heading", { level: 1, name: "Horario" });

let sent = 0;
const sending = (respond: () => Response) =>
  http.post(apiUrl(bookingAnnouncementPath), () => {
    sent += 1;
    return respond();
  });

// Owner, 2026-12-23 (booking ADR-0022, boards AP).
describe("Horario before the opening", () => {
  useMockServer();
  beforeEach(() => {
    sent = 0;
    server.use(...signedInHandlers());
  });

  it("asks for the first week's classes before there is anything to announce", async () => {
    server.use(bookingAnnouncementHandler({ ...waiting, firstWeekClasses: 0 }));
    renderAdmin("/horario");

    expect(await band()).toHaveTextContent(
      "Las clientas todavía no ven el horario. Carga la semana del lun 18 ene para avisarles.",
    );
    expect(
      screen.queryByRole("button", { name: press }),
    ).not.toBeInTheDocument();
  });

  it("asks first, sends once and says who to write to", async () => {
    server.use(
      bookingAnnouncementHandler(waiting),
      sending(() =>
        jsonResponse({ ...waiting, announcedAt, withoutNotices: unreached }),
      ),
    );
    const { user } = renderAdmin("/horario");

    expect(await band()).toHaveTextContent(
      "Las clientas todavía no ven el horario. Hay 21 clases en la primera semana.",
    );
    await user.click(screen.getByRole("button", { name: press }));
    const ask = await screen.findByRole("alertdialog", {
      name: "¿Avisar que ya pueden reservar?",
    });
    expect(ask).toHaveTextContent(
      "Las clientas verán el horario y podrán reservar. Avisaremos a las 14 que ya compraron. Hay 21 clases en la primera semana.",
    );
    expect(sent).toBe(0);
    await user.click(within(ask).getByRole("button", { name: "Sí, avisar" }));

    const write = await screen.findByRole("alertdialog", {
      name: "Las clientas ya ven el horario",
    });
    expect(write).toHaveTextContent(
      "Carla, Rosa y Lucía no reciben avisos en el teléfono. Escríbeles.",
    );
    expect(
      within(write).getByRole("link", { name: "WhatsApp a Carla Mendoza" }),
    ).toHaveAttribute("href", "https://wa.me/59170711001");
    expect(within(write).getAllByRole("link")).toHaveLength(2);
    expect(within(write).getByText("Celular incompleto")).toBeVisible();
    await user.click(within(write).getByRole("button", { name: "Listo" }));

    expect(sent).toBe(1);
    expect(await band()).toHaveTextContent(
      "Avisaste el vie 15 ene. Las clientas ya ven el horario.",
    );
    expect(
      screen.queryByRole("button", { name: press }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Escribir a 3 sin avisos" }),
    );
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "Las clientas ya ven el horario",
    );
  });

  it("just closes when a notice reaches everybody", async () => {
    server.use(
      bookingAnnouncementHandler(waiting),
      sending(() => jsonResponse({ ...waiting, announcedAt })),
    );
    const { user } = renderAdmin("/horario");
    await user.click(await screen.findByRole("button", { name: press }));
    await user.click(await screen.findByRole("button", { name: "Sí, avisar" }));

    expect(await screen.findByText("Avisaste el vie 15 ene.")).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: /sin avisos/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps the question open when it could not be sent", async () => {
    server.use(
      bookingAnnouncementHandler(waiting),
      sending(() => problemResponse(500, "internal_error")),
    );
    const { user } = renderAdmin("/horario");
    await user.click(await screen.findByRole("button", { name: press }));
    await user.click(await screen.findByRole("button", { name: "Sí, avisar" }));

    expect(
      await screen.findByText(
        "No pudimos enviar el aviso. Inténtalo de nuevo.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Sí, avisar" })).toBeEnabled();
  });

  // Owner, 2026-12-26: with no opening date there is nothing to send yet.
  it("tells the Administrator that nobody can book while there is no date", async () => {
    server.use(
      bookingAnnouncementHandler(noAnnouncement),
      studioRulesHandler({ ...studioRules, bookingOpen: false }),
    );
    renderAdmin("/horario");

    expect(
      await screen.findByText("Las clientas todavía no pueden reservar."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: press }),
    ).not.toBeInTheDocument();
  });

  it("shows no strip when there is nothing to announce", async () => {
    renderAdmin("/horario");
    await heading();
    expect(
      screen.queryByRole("region", { name: "Aviso de apertura" }),
    ).not.toBeInTheDocument();
  });
});

describe("Horario before the opening, for the Coordinator", () => {
  useMockServer();

  // An announcement read from her session would fail: nobody handles it.
  it.each([false, true])(
    "says only that Clients cannot book yet (open: %s)",
    async (bookingOpen) => {
      server.use(
        studioRulesHandler({
          ...studioRules,
          openingDate: "2027-01-18" as never,
          bookingOpen,
        } as never),
        ...coordinatorHandlers(),
      );
      renderAdmin("/horario");
      await heading();

      const line = "Las clientas todavía no pueden reservar.";
      if (bookingOpen) {
        await screen.findByText(/0 clases esta semana/);
        expect(screen.queryByText(line)).not.toBeInTheDocument();
      } else {
        expect(await screen.findByText(line)).toBeVisible();
      }
      expect(
        screen.queryByRole("button", { name: press }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Aviso de apertura" }),
      ).not.toBeInTheDocument();
    },
  );
});

describe("Horario before the opening on a phone", () => {
  useMockServer();
  useNarrowViewport();

  it("shows the strip once, with its button", async () => {
    server.use(bookingAnnouncementHandler(waiting), ...signedInHandlers());
    renderAdmin("/horario");

    await expect(
      screen.findAllByRole("button", { name: press }),
    ).resolves.toHaveLength(1);
  });
});
