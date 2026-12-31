import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { page } from "../../test/booking-handlers";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

// RW-ajustes-plan-editar-recomendacion and RW-ajustes-plan-etiqueta-repetida
// (follow-up 333, owner 2026-12-17): the tag that sets a Plan apart in the
// app, with a soft hint when its duration already has one.
const plansPath = "/api/v1/administrator/plans";
const plan = (overrides: Record<string, unknown>) => ({
  id: "7a1b2c3d-0000-5000-8000-000000000003",
  name: "Bimestral 16 clases",
  durationDays: 60,
  recommendedWeeklyClasses: 3,
  badge: null,
  weeklyClassCap: 3,
  durationMonths: 2,
  classAllowance: 16,
  priceCentavos: 112_000,
  displayOrder: 6,
  hiddenAt: null,
  ...overrides,
});
const bimestral16 = plan({});
const bimestral24 = plan({
  id: "7a1b2c3d-0000-5000-8000-000000000007",
  name: "Bimestral 24 clases",
  badge: "Ideal para empezar",
  displayOrder: 7,
});
const trimestral = plan({
  id: "7a1b2c3d-0000-5000-8000-000000000009",
  name: "Trimestral 36 clases",
  durationDays: 90,
  badge: "Más clases",
  displayOrder: 9,
});

const single = plan({
  id: "7a1b2c3d-0000-5000-8000-000000000001",
  name: "Clase suelta",
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 1,
  recommendedWeeklyClasses: null,
  badge: "Una etiqueta de antes, muy larga",
  displayOrder: 1,
});

const editBimestral16 = async (onSave: (body: unknown) => void) => {
  server.use(
    http.get(apiUrl(plansPath), () =>
      jsonResponse(page([bimestral16, bimestral24, trimestral])),
    ),
    http.put(apiUrl(`${plansPath}/${bimestral16.id}`), async ({ request }) => {
      onSave(await request.json());
      return jsonResponse(bimestral16);
    }),
  );
  const rendered = renderAdmin("/ajustes/planes");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Bimestral 16 clases" }),
  );
  const panel = await screen.findByRole("dialog", { name: "Editar plan" });
  return { ...rendered, panel };
};

describe("Planes: the Plan's tag", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it("sets a tag of up to 20 characters, shows it as the app will, and counts it", async () => {
    let body: unknown;
    const { user, panel } = await editBimestral16((sent) => (body = sent));
    const tag = within(panel).getByLabelText("Etiqueta (opcional)");

    expect(tag).toHaveValue("");
    expect(tag).toHaveAttribute("maxLength", "20");
    expect(tag).toHaveAccessibleDescription(
      expect.stringContaining(
        "Hasta 20 caracteres. En la app el plan se destaca con borde y esta etiqueta:",
      ),
    );
    await user.type(tag, "Mejor precio");
    expect(within(panel).getByText("12/20")).toBeInTheDocument();
    expect(within(panel).getByTestId("plan-badge-preview")).toHaveTextContent(
      "Mejor precio",
    );
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toEqual({
        name: "Bimestral 16 clases",
        durationDays: 60,
        recommendedWeeklyClasses: 3,
        badge: "Mejor precio",
        classAllowance: 16,
        priceCentavos: 112_000,
        displayOrder: 6,
      }),
    );
  });

  it("hints, without blocking, when another Plan of the same duration has a tag", async () => {
    let body: unknown;
    const { user, panel } = await editBimestral16((sent) => (body = sent));
    const hint =
      "«Bimestral 24 clases» también tiene etiqueta en Bimestral. Te recomendamos una sola etiqueta por duración para que destaque. Puedes guardar igual.";

    expect(within(panel).queryByText(hint)).not.toBeInTheDocument();
    await user.type(
      within(panel).getByLabelText("Etiqueta (opcional)"),
      "Mejor precio",
    );
    expect(within(panel).getByText(hint)).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(body).toMatchObject({ badge: "Mejor precio" }));
  });

  // Independent review: Clients never see a hidden Plan, so its tag does not
  // compete; the hint is read out as it appears.
  it("leaves a hidden Plan's tag out of the hint and announces the hint", async () => {
    server.use(
      http.get(apiUrl(plansPath), ({ request }) => {
        const params = new URL(request.url).searchParams;
        expect(params.get("visibility")).toBe("all");
        return jsonResponse(
          page([
            bimestral16,
            plan({
              id: "7a1b2c3d-0000-5000-8000-000000000008",
              name: "Bimestral antiguo",
              badge: "Oferta",
              hiddenAt: "2026-09-20T12:00:00.000Z",
            }),
            trimestral,
          ]),
        );
      }),
    );
    const { user } = renderAdmin("/ajustes/planes");
    await user.click(
      await screen.findByRole("button", { name: "Bimestral 16 clases" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Editar plan" });

    await user.type(
      within(panel).getByLabelText("Etiqueta (opcional)"),
      "Mejor precio",
    );
    expect(within(panel).getByText("12/20")).toBeInTheDocument();
    expect(within(panel).queryByText(/también tiene etiqueta/)).toBeNull();
    await user.selectOptions(within(panel).getByLabelText("Vigencia"), "90");
    expect(within(panel).getByRole("status")).toHaveTextContent(
      "«Trimestral 36 clases» también tiene etiqueta en Trimestral.",
    );
  });

  it("keeps a recommendation of 6 when only the price changes", async () => {
    let body: unknown;
    server.use(
      http.get(apiUrl(plansPath), () =>
        jsonResponse(page([plan({ recommendedWeeklyClasses: 6 })])),
      ),
      http.put(
        apiUrl(`${plansPath}/${bimestral16.id}`),
        async ({ request }) => {
          body = await request.json();
          return jsonResponse(bimestral16);
        },
      ),
    );
    const { user } = renderAdmin("/ajustes/planes");
    await user.click(
      await screen.findByRole("button", { name: "Bimestral 16 clases" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Editar plan" });
    await user.clear(within(panel).getByLabelText("Precio"));
    await user.type(within(panel).getByLabelText("Precio"), "1.150,00");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toMatchObject({
        recommendedWeeklyClasses: 6,
        priceCentavos: 115_000,
      }),
    );
  });

  it("clears a tag", async () => {
    let body: unknown;
    server.use(
      http.get(apiUrl(plansPath), () =>
        jsonResponse(page([plan({ badge: "Mejor precio" })])),
      ),
      http.put(
        apiUrl(`${plansPath}/${bimestral16.id}`),
        async ({ request }) => {
          body = await request.json();
          return jsonResponse(bimestral16);
        },
      ),
    );
    const { user } = renderAdmin("/ajustes/planes");
    await user.click(
      await screen.findByRole("button", { name: "Bimestral 16 clases" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Editar plan" });

    expect(within(panel).getByLabelText("Etiqueta (opcional)")).toHaveValue(
      "Mejor precio",
    );
    await user.clear(within(panel).getByLabelText("Etiqueta (opcional)"));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(body).toMatchObject({ badge: null }));
  });

  // The app draws the single class as a line of its own, without a tag.
  it("offers no tag on the single class, and clears one saved before", async () => {
    let body: unknown;
    server.use(
      http.get(apiUrl(plansPath), () =>
        jsonResponse(page([single, bimestral16])),
      ),
      http.put(apiUrl(`${plansPath}/${single.id}`), async ({ request }) => {
        body = await request.json();
        return jsonResponse(single);
      }),
    );
    const { user } = renderAdmin("/ajustes/planes");
    await user.click(
      await screen.findByRole("button", { name: "Clase suelta" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Editar plan" });

    expect(within(panel).queryByLabelText("Etiqueta (opcional)")).toBeNull();
    expect(
      within(panel).queryByText(/En la app el plan se destaca/),
    ).toBeNull();
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(body).toMatchObject({ classAllowance: 1, badge: null }),
    );
  });

  it("leaves the single class's old tag out of the hint", async () => {
    server.use(
      http.get(apiUrl(plansPath), () =>
        jsonResponse(page([single, plan({ durationDays: 30 })])),
      ),
    );
    const { user } = renderAdmin("/ajustes/planes");
    await user.click(
      await screen.findByRole("button", { name: "Bimestral 16 clases" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Editar plan" });
    await user.type(
      within(panel).getByLabelText("Etiqueta (opcional)"),
      "Mejor precio",
    );
    expect(within(panel).queryByText(/también tiene etiqueta/)).toBeNull();
  });
});
