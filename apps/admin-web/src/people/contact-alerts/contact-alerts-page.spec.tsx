import type {
  ContactAlertItemDto,
  ContactAlertListDto,
} from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import {
  expectClientInitials,
  expectClientPhoto,
  herPhoto,
} from "../../test/client-photo-fixtures";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";
import { useNarrowViewport } from "../../test/viewport";

const path = "/api/v1/administrator/contact-alerts";

const valeria: ContactAlertItemDto = {
  clientId: "c1000000-0000-5000-8000-000000000001",
  name: "Valeria Quiroga",
  photo: null,
  phone: "+591 70011005",
  startedOn: "2026-10-02",
  reasons: ["no_booking_7_days"],
};

const daniela: ContactAlertItemDto = {
  clientId: "c1000000-0000-5000-8000-000000000002",
  name: "Daniela Rojas",
  photo: null,
  phone: null,
  startedOn: "2026-10-05",
  reasons: ["fewer_than_2_classes_by_day_15", "no_booking_7_days"],
};

const monica: ContactAlertItemDto = {
  clientId: "c1000000-0000-5000-8000-000000000003",
  name: "Mónica Salvatierra",
  photo: null,
  phone: "+54 91123456789",
  startedOn: "2026-09-20",
  reasons: ["fewer_than_4_classes_in_first_30_days"],
};

const gabriela: ContactAlertItemDto = {
  ...valeria,
  clientId: "c1000000-0000-5000-8000-000000000004",
  name: "Gabriela Rojas",
  planEndsOn: "2026-12-01",
  reasons: [],
  planReasons: ["plan_ends_within_5_days"],
};

const paola: ContactAlertItemDto = {
  ...valeria,
  clientId: "c1000000-0000-5000-8000-000000000005",
  name: "Paola Quiroga",
  phone: "+591 70088990",
  planEndsOn: "2026-11-18",
  reasons: [],
  planReasons: ["plan_expired_not_renewed"],
};

const contactsPath = `/api/v1/administrator/clients/${valeria.clientId}/contacts`;

const list = (items: ContactAlertItemDto[]): ContactAlertListDto => ({
  items,
  totalItems: items.length,
});

const heading = () =>
  screen.findByRole("heading", { level: 1, name: "Para contactar" });

describe("AW39 Para contactar", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it("lists clientas with phone, reasons, and WhatsApp", async () => {
    server.use(
      http.get(apiUrl(path), () =>
        jsonResponse(list([valeria, daniela, monica])),
      ),
    );
    renderAdmin("/clientas/para-contactar");
    expect(await screen.findByText("3 clientas")).toBeVisible();
    const row = (await screen.findByText("Valeria Quiroga")).closest(
      "tr",
    ) as HTMLElement;
    expect(within(row).getByText("🇧🇴 +591 70011005")).toBeInTheDocument();
    expect(
      within(row).getByText("Nueva · 7 días sin reservar"),
    ).toBeInTheDocument();
    // The message is written and signed by who is signed in.
    const whatsapp = within(row).getByRole("link", { name: "WhatsApp" });
    await waitFor(() => {
      expect(whatsapp).toHaveAttribute(
        "href",
        `https://wa.me/59170011005?text=${encodeURIComponent(
          "Hola, Valeria. Soy Paola, de Emma Pilates Studio. ¿Te ayudo a encontrar un horario esta semana?",
        )}`,
      );
    });
    expect(whatsapp).toHaveAttribute("target", "_blank");

    // FIX-037: a foreign number keeps its own code in the WhatsApp link.
    const foreign = screen
      .getByText("Mónica Salvatierra")
      .closest("tr") as HTMLElement;
    expect(within(foreign).getByText("🇦🇷 +54 91123456789")).toBeVisible();
    expect(
      within(foreign).getByRole("link", { name: "WhatsApp" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\/wa\.me\/5491123456789\?text=/),
    );

    const withoutPhone = screen
      .getByText("Daniela Rojas")
      .closest("tr") as HTMLElement;
    expect(within(withoutPhone).getByText("Sin teléfono")).toBeInTheDocument();
    expect(
      within(withoutPhone).queryByRole("link", { name: "WhatsApp" }),
    ).not.toBeInTheDocument();
    expect(
      within(withoutPhone).getByText("Nueva · 7 días sin reservar"),
    ).toBeInTheDocument();
  });

  it("FIX-041 shows a Client's photo, or her initials without one", async () => {
    server.use(
      http.get(apiUrl(path), () =>
        jsonResponse(list([{ ...valeria, photo: herPhoto }, daniela])),
      ),
    );
    renderAdmin("/clientas/para-contactar");

    const row = (await screen.findByText("Valeria Quiroga")).closest(
      "tr",
    ) as HTMLElement;
    expectClientPhoto(row, "Valeria Quiroga");
    const without = screen
      .getByText("Daniela Rojas")
      .closest("tr") as HTMLElement;
    expectClientInitials(without, "Daniela Rojas", "DR");
  });

  it("says the real reason, the most urgent first", async () => {
    server.use(
      http.get(apiUrl(path), () =>
        jsonResponse(list([paola, valeria, gabriela])),
      ),
    );
    renderAdmin("/clientas/para-contactar");

    const row = (await screen.findByText("Paola Quiroga")).closest(
      "tr",
    ) as HTMLElement;
    expect(within(row).getByText("Venció el mié 18 nov")).toBeVisible();
    expect(within(row).getByRole("link", { name: "WhatsApp" })).toHaveAttribute(
      "href",
      expect.stringContaining(
        encodeURIComponent(
          "Tu plan venció el mié 18 nov. ¿Te ayudo a renovarlo?",
        ),
      ),
    );
    expect(screen.getByText("Vence el mar 1 dic")).toBeVisible();
    expect(
      screen
        .getAllByText(/^(Gabriela Rojas|Valeria Quiroga|Paola Quiroga)$/)
        .map((name) => name.textContent),
    ).toEqual(["Gabriela Rojas", "Valeria Quiroga", "Paola Quiroga"]);
  });

  it("says who does not want promotions, and opens WhatsApp empty once her plan ended", async () => {
    server.use(
      http.get(apiUrl(path), () =>
        jsonResponse(list([{ ...paola, promotionsRefused: true }, valeria])),
      ),
    );
    renderAdmin("/clientas/para-contactar");

    const row = (await screen.findByText("Paola Quiroga")).closest(
      "tr",
    ) as HTMLElement;
    expect(screen.getAllByText("No quiere promociones")).toHaveLength(1);
    expect(within(row).getByText("No quiere promociones")).toBeVisible();
    expect(within(row).getByRole("link", { name: "WhatsApp" })).toHaveAttribute(
      "href",
      "https://wa.me/59170088990",
    );
  });

  it("notes a contact with what happened and a note, and she leaves the list", async () => {
    let items = [valeria, daniela];
    const sent = jest.fn();
    server.use(
      http.get(apiUrl(path), () => jsonResponse(list(items))),
      http.post(apiUrl(contactsPath), async ({ request }) => {
        sent(await request.json());
        items = [daniela];
        return jsonResponse({}, 201);
      }),
    );
    const { user } = renderAdmin("/clientas/para-contactar");
    await screen.findByText("Valeria Quiroga");

    await user.click(
      screen.getAllByRole("button", {
        name: "Anotar contacto",
      })[0] as HTMLElement,
    );
    const panel = within(
      await screen.findByRole("dialog", { name: "Anotar contacto" }),
    );
    expect(panel.getByText("Valeria Quiroga · 🇧🇴 +591 70011005")).toBeVisible();
    await user.click(panel.getByRole("button", { name: "Guardar" }));
    expect(await panel.findByText("Elige qué pasó.")).toBeVisible();
    expect(sent).not.toHaveBeenCalled();

    await user.click(panel.getByRole("radio", { name: "Va a renovar" }));
    await user.type(panel.getByLabelText("Nota (opcional)"), " Paga el lunes ");
    await user.click(panel.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("Contacto anotado · Va a renovar"),
    ).toBeVisible();
    expect(sent).toHaveBeenCalledWith({
      outcome: "will_renew",
      note: "Paga el lunes",
    });
    await waitFor(() => {
      expect(screen.queryByText("Valeria Quiroga")).not.toBeInTheDocument();
    });
    expect(screen.getByText("1 clienta")).toBeVisible();
  });

  it("leaves another person's note open when a slow save finishes", async () => {
    let finish = () => {};
    const slow = new Promise<void>((resolve) => {
      finish = resolve;
    });
    server.use(
      http.get(apiUrl(path), () => jsonResponse(list([valeria, daniela]))),
      http.post(apiUrl(contactsPath), async () => {
        await slow;
        return jsonResponse({}, 201);
      }),
    );
    const { user } = renderAdmin("/clientas/para-contactar");
    const open = async (index: number) => {
      const buttons = await screen.findAllByRole("button", {
        name: "Anotar contacto",
      });
      await user.click(buttons[index] as HTMLElement);
      return within(
        await screen.findByRole("dialog", { name: "Anotar contacto" }),
      );
    };
    const first = await open(0);
    await user.click(first.getByRole("radio", { name: "Respondió" }));
    await user.click(first.getByRole("button", { name: "Guardar" }));
    await user.keyboard("{Escape}");
    const second = await open(1);
    await user.type(second.getByLabelText("Nota (opcional)"), "Llamar");
    finish();

    expect(
      await screen.findByText("Contacto anotado · Respondió"),
    ).toBeInTheDocument();
    expect(second.getByLabelText("Nota (opcional)")).toHaveValue("Llamar");
  });

  it("keeps what was written when the contact cannot be noted", async () => {
    server.use(
      http.get(apiUrl(path), () => jsonResponse(list([valeria]))),
      http.post(apiUrl(contactsPath), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = renderAdmin("/clientas/para-contactar");
    await user.click(
      await screen.findByRole("button", { name: "Anotar contacto" }),
    );
    await user.click(await screen.findByRole("radio", { name: "Respondió" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText(
        "No pudimos anotar el contacto. Inténtalo de nuevo.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: "Respondió" })).toBeChecked();
  });

  it("shows the empty card", async () => {
    server.use(http.get(apiUrl(path), () => jsonResponse(list([]))));
    renderAdmin("/clientas/para-contactar");
    expect(
      await screen.findByText("Nadie para contactar por ahora."),
    ).toBeVisible();
    // W23: the list holds more than her first 90 days, so nothing explains it.
    expect(screen.queryByText(/90 días/)).toBeNull();
  });

  it("is a Clientas tab for the Coordinator", async () => {
    server.use(
      ...coordinatorHandlers(),
      http.get(apiUrl(path), () => jsonResponse(list([valeria]))),
    );
    renderAdmin("/clientas/para-contactar");
    await heading();

    const tabs = screen.getByRole("navigation", {
      name: "Páginas de Clientas",
    });
    expect(
      within(tabs)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Todas", "Para contactar", "Pausas"]);
  });
});

describe("AW39 Para contactar at 420 px", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it("still names the Client and the actions", async () => {
    server.use(http.get(apiUrl(path), () => jsonResponse(list([valeria]))));
    renderAdmin("/clientas/para-contactar");
    expect(await screen.findByText("Valeria Quiroga")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Anotar contacto" }),
    ).toBeInTheDocument();
  });
});
