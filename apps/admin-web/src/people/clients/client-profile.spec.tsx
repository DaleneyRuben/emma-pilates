import type { AdminClientDetailDto } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";

// IDN-009 (follow-up 156): AW22 «Editar perfil» corrects the name and phone
// for the Administrator and the Coordinator; the Coordinator's panel shows no
// amount and cannot close an Account (ADR-0102).
const saved: unknown[] = [];
const handlers = (detail: AdminClientDetailDto) => [
  http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
  http.get(apiUrl(`${clientsPath}/:clientId`), () => jsonResponse(detail)),
  acquisitionHandler(),
  http.patch(apiUrl(`${clientsPath}/:clientId`), async ({ request }) => {
    const body = (await request.json()) as { name: string; phone: string };
    saved.push(body);
    return jsonResponse({ ...detail, ...body });
  }),
];

const openLucia = async () => {
  const rendered = renderAdmin("/clientas");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  return {
    ...rendered,
    panel: await screen.findByRole("region", { name: "Lucía Fernández" }),
  };
};

describe("AW22 Editar perfil", () => {
  useMockServer();
  beforeEach(() => {
    saved.length = 0;
  });

  it("lets the Administrator correct the name and phone", async () => {
    server.use(...signedInHandlers(), ...handlers(luciaDetail));
    const { panel, user } = await openLucia();

    await user.click(
      await within(panel).findByRole("button", { name: "Editar perfil" }),
    );
    const name = within(panel).getByLabelText("Nombre");
    await user.clear(name);
    await user.type(name, "Lucía Fernández Paz");
    // FIX-037: «Celular» is required and starts from the stored number.
    expect(
      within(panel).getByRole("button", { name: "País: Bolivia, +591" }),
    ).toBeInTheDocument();
    const phone = within(panel).getByLabelText("Celular");
    expect(phone).toHaveValue("70011001");
    await user.clear(phone);
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(
      await within(panel).findByText("Escribe su celular."),
    ).toBeInTheDocument();
    expect(saved).toEqual([]);

    await user.type(phone, "71234567");
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(
      await within(panel).findByText("Guardamos los cambios del perfil."),
    ).toBeInTheDocument();
    expect(saved).toEqual([
      { name: "Lucía Fernández Paz", phone: "+591 71234567" },
    ]);
    expect(within(panel).getByText(luciaDetail.email)).toBeInTheDocument();
  });

  it("marks that she does not want promotions, and takes the mark off", async () => {
    const contactLists = jest.fn();
    server.use(...signedInHandlers(), ...handlers(luciaDetail));
    server.use(
      http.get(apiUrl("/api/v1/administrator/contact-alerts"), () => {
        contactLists();
        return jsonResponse({ items: [], totalItems: 0 });
      }),
    );
    const { panel, user } = await openLucia();
    // The menu's count read it once.
    await waitFor(() => expect(contactLists).toHaveBeenCalledTimes(1));
    const choose = async (option: string) => {
      await user.click(
        await within(panel).findByRole("button", { name: "Editar perfil" }),
      );
      const field = within(panel).getByLabelText("Promociones");
      expect(field).toHaveAccessibleDescription(
        "Los avisos de su plan y sus clases siguen igual.",
      );
      await user.selectOptions(field, option);
      await user.click(
        within(panel).getByRole("button", { name: "Guardar cambios" }),
      );
    };

    await choose("No quiere recibirlas");
    await within(panel).findByText("Guardamos los cambios del perfil.");
    expect(saved).toEqual([
      {
        name: "Lucía Fernández",
        phone: luciaDetail.phone,
        promotionsRefused: true,
      },
    ]);
    // «Para contactar» does not keep the message from before.
    await waitFor(() => expect(contactLists).toHaveBeenCalledTimes(2));

    server.use(...handlers({ ...luciaDetail, promotionsRefused: true }));
    await choose("Sin indicar");
    await waitFor(() => expect(saved).toHaveLength(2));
    expect(saved[1]).toMatchObject({ promotionsRefused: false });
  });

  // FIX-037 review: a stored phone left untouched goes back as it was, even
  // one from a country outside the list or from before the rule.
  it("keeps an untouched stored phone when only the name changes", async () => {
    server.use(
      ...signedInHandlers(),
      ...handlers({ ...luciaDetail, phone: "+44 7911123456" }),
    );
    const { panel, user } = await openLucia();

    await user.click(
      await within(panel).findByRole("button", { name: "Editar perfil" }),
    );
    const name = within(panel).getByLabelText("Nombre");
    await user.clear(name);
    await user.type(name, "Lucía Fernández Paz");
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(
      await within(panel).findByText("Guardamos los cambios del perfil."),
    ).toBeInTheDocument();
    expect(saved).toEqual([
      { name: "Lucía Fernández Paz", phone: "+44 7911123456" },
    ]);
  });

  it("asks for a name and keeps the form on a failed save", async () => {
    server.use(...signedInHandlers(), ...handlers(luciaDetail));
    const { panel, user } = await openLucia();
    await user.click(
      await within(panel).findByRole("button", { name: "Editar perfil" }),
    );

    await user.clear(within(panel).getByLabelText("Nombre"));
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(
      await within(panel).findByText("Escribe el nombre de la clienta."),
    ).toBeInTheDocument();
    expect(saved).toEqual([]);

    server.use(
      http.patch(apiUrl(`${clientsPath}/:clientId`), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    await user.type(within(panel).getByLabelText("Nombre"), "Lucía");
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(
      await within(panel).findByText(
        "No pudimos guardar los cambios. Inténtalo de nuevo.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the Coordinator no amount and no «Cerrar cuenta»", async () => {
    server.use(...coordinatorHandlers(), ...handlers(luciaDetail));
    const { panel } = await openLucia();

    expect(
      await within(panel).findByRole("button", { name: "Editar perfil" }),
    ).toBeInTheDocument();
    expect(within(panel).queryByText("Crédito")).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Cerrar cuenta" }),
    ).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", {
        name: "Dar clase de cortesía",
      }),
    ).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Devolver una clase" }),
    ).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain("Bs");
  });
});
