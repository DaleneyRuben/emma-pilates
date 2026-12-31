import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { page } from "../../test/booking-handlers";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const plansPath = "/api/v1/administrator/plans";
const unsaved =
  "Tienes cambios sin guardar. Guárdalos antes de mostrar el plan.";

const plan = {
  id: "7a1b2c3d-0000-5000-8000-000000000003",
  name: "Bimestral 16 clases",
  durationDays: 60,
  recommendedWeeklyClasses: 3,
  badge: null,
  weeklyClassCap: 3,
  durationMonths: 2,
  classAllowance: 16,
  priceCentavos: 112_000,
  displayOrder: 3,
  hiddenAt: null as string | null,
};
const hidden = { ...plan, hiddenAt: "2026-09-20T12:00:00.000Z" };

// V09-17: the visibility is saved apart from the form, so showing a Plan
// with changes typed would publish the old price.
describe("a Plan with changes not saved", () => {
  useMockServer();
  let stored: typeof plan;
  let sent: unknown[];
  let prices: unknown[];

  beforeEach(() => {
    stored = hidden;
    sent = [];
    prices = [];
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl(plansPath), ({ request }) => {
        const visibility = new URL(request.url).searchParams.get("visibility");
        const leftOut = visibility === "visible" && stored.hiddenAt !== null;
        return jsonResponse(page(leftOut ? [] : [stored]));
      }),
      http.put(apiUrl(`${plansPath}/${plan.id}`), async ({ request }) => {
        const body = (await request.json()) as { priceCentavos: number };
        prices.push(body.priceCentavos);
        stored = { ...stored, priceCentavos: body.priceCentavos };
        return jsonResponse(stored);
      }),
      http.put(
        apiUrl(`${plansPath}/${plan.id}/visibility`),
        async ({ request }) => {
          const body = (await request.json()) as { visible: boolean };
          sent.push(body);
          stored = body.visible ? { ...stored, hiddenAt: null } : hidden;
          return jsonResponse(stored);
        },
      ),
    );
  });

  const openPlan = async (path = "/ajustes/planes") => {
    const { user } = renderAdmin(path);
    const open = async () => {
      await user.click(await screen.findByRole("button", { name: plan.name }));
      return within(await screen.findByRole("dialog", { name: "Editar plan" }));
    };
    const panel = await open();
    const typePrice = async (price: string) => {
      await user.clear(panel.getByLabelText("Precio"));
      await user.type(panel.getByLabelText("Precio"), price);
    };
    return { user, panel, open, typePrice };
  };
  const show = { name: "Mostrar en la app" };
  const hide = { name: "Ocultar en la app" };

  it("is not shown in the app: it says to save first", async () => {
    const { user, panel, typePrice } = await openPlan();
    await typePrice("1.180,00");
    expect(panel.queryByText(unsaved)).not.toBeInTheDocument();
    await user.click(panel.getByRole("button", show));

    expect(await panel.findByText(unsaved)).toBeVisible();
    expect(panel.getByLabelText("Precio")).toHaveValue("1.180,00");
    expect(sent).toEqual([]);
  });

  it("drops the notice once the change is undone, and can be shown", async () => {
    const { user, panel, typePrice } = await openPlan();
    await typePrice("1.180,00");
    await user.click(panel.getByRole("button", show));
    await panel.findByText(unsaved);

    await typePrice("1.120,00");
    expect(panel.queryByText(unsaved)).not.toBeInTheDocument();
    // Another change is not a new attempt to show it.
    await typePrice("1.190,00");
    expect(panel.queryByText(unsaved)).not.toBeInTheDocument();

    await typePrice("1.120,00");
    await user.click(panel.getByRole("button", show));
    await waitFor(() => expect(sent).toEqual([{ visible: true }]));
  });

  it("is shown with the new price once saved", async () => {
    const { user, panel, open, typePrice } = await openPlan();
    await typePrice("1.180,00");
    await user.click(panel.getByRole("button", show));
    await panel.findByText(unsaved);
    await user.click(panel.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(prices).toEqual([118_000]));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    const again = await open();
    expect(again.queryByText(unsaved)).not.toBeInTheDocument();
    expect(again.getByLabelText("Precio")).toHaveValue("1.180,00");
    await user.click(again.getByRole("button", show));
    await waitFor(() => expect(sent).toEqual([{ visible: true }]));
  });

  // The second list drops the Plan from its rows as soon as it is hidden.
  it.each(["/ajustes/planes", "/ajustes/planes?visibility=visible"])(
    "is hidden without losing what was typed, from %s",
    async (path) => {
      stored = plan;
      const { user, panel, typePrice } = await openPlan(path);
      await typePrice("1.180,00");
      await user.click(panel.getByRole("button", hide));
      await user.click(
        within(await screen.findByRole("alertdialog")).getByRole("button", {
          name: "Ocultar",
        }),
      );

      expect(await panel.findByRole("button", show)).toBeVisible();
      expect(sent).toEqual([{ visible: false }]);
      expect(panel.getByLabelText("Precio")).toHaveValue("1.180,00");
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

      await user.click(panel.getByRole("button", { name: "Guardar" }));
      await waitFor(() => expect(prices).toEqual([118_000]));
    },
  );
});
