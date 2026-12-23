import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  paolaProfile,
  signedInHandlers,
  staffProfilePath,
} from "../test/session-handlers";
import { monthResultPath, seededMonthResult } from "../test/report-fixtures";
import { useNarrowViewport } from "../test/viewport";

/** The month's Nutritionist cost, the one figure the page reads. */
const nutritionistCost = (nutritionistCostCentavos: number) =>
  http.get(apiUrl(monthResultPath), () =>
    jsonResponse({
      ...seededMonthResult("2026-11"),
      nutritionistCostCentavos,
    }),
  );

const quedaria = () => screen.findByRole("region", { name: "Quedaría al mes" });

const heading = () =>
  screen.findByRole("heading", { level: 1, name: "Simulador" });

const fill = async (
  user: ReturnType<typeof renderAdmin>["user"],
  name: string,
  value: string,
) => {
  const field = screen.getByRole("textbox", { name });
  await user.clear(field);
  await user.type(field, value);
};

describe("Simulador on a desktop browser", () => {
  useMockServer();
  beforeEach(() => server.use(nutritionistCost(0), ...signedInHandlers()));

  it("shows the owner's check and its derivation, and nothing is saved", async () => {
    const { user } = renderAdmin("/informes/simulador");
    expect(await heading()).toBeVisible();
    expect(screen.getByText(/Nada se guarda/)).toBeVisible();
    const assumptions = screen.getByRole("region", { name: "Tus supuestos" });
    expect(within(assumptions).getAllByRole("textbox")).toHaveLength(8);

    await fill(user, "Clases por semana", "33");
    await fill(user, "Clientas por clase", "4");
    await fill(user, "Precio por clase para la clienta (Bs)", "70");
    await fill(user, "Pago por clase a la instructora (Bs)", "65");
    await fill(user, "Clientas incluidas en el pago", "4");
    await fill(user, "Pago por clienta extra (Bs)", "8");
    await fill(user, "Costos fijos (Bs)", "21175");
    await fill(user, "Impuestos (%)", "16");

    // 143 classes × 4 × Bs 70 = Bs 40.040; tax Bs 6.406,40; Trainer pay
    // 143 × Bs 65 = Bs 9.295.
    const result = await quedaria();
    expect(within(result).getByText("Bs 3.163,60")).toBeVisible();
    expect(within(result).getByText(/143 clases/)).toBeVisible();
    // FIX-091 (W12 A): what would come in and go out, beside the inputs.
    expect(
      within(within(result).getByText("Entraría").parentElement!).getByText(
        "Bs 40.040",
      ),
    ).toBeVisible();
    expect(
      within(within(result).getByText("Saldría").parentElement!).getByText(
        "Bs 36.876,40",
      ),
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("region", { name: "Punto de equilibrio" }),
      ).getByText("Bs 36.273,81"),
    ).toBeVisible();
    // FIX-088: the derivation in words and bolivianos, not a raw formula.
    expect(
      screen.getByText(
        "(costos fijos Bs 21.175 + pago a instructoras Bs 9.295 + nutricionista Bs 0) ÷ (1 − 16 % de impuesto) = Bs 36.273,81",
      ),
    ).toBeVisible();

    const projection = screen.getByRole("region", { name: "Proyección" });
    expect(within(projection).getByRole("table")).toBeVisible();
    const base = within(projection).getByRole("row", { name: /3 meses Base/ });
    expect(within(base).getByText("Bs 120.120")).toBeVisible();
    expect(within(base).getByText("Bs 9.490,80")).toBeVisible();
    expect(
      within(projection).getByRole("row", { name: /12 meses Alto/ }),
    ).toBeVisible();
    expect(
      within(projection).getByRole("row", { name: /6 meses Bajo/ }),
    ).toBeVisible();
  });

  it("adds the month's Nutritionist to the costs", async () => {
    server.use(nutritionistCost(15_000));
    renderAdmin("/informes/simulador");

    const result = await quedaria();
    expect(
      within(
        screen.getByRole("region", { name: "Punto de equilibrio" }),
      ).getByText("Bs 36.452,38"),
    ).toBeVisible();
    expect(
      screen.getByText(
        "(costos fijos Bs 21.175 + pago a instructoras Bs 9.295 + nutricionista Bs 150) ÷ (1 − 16 % de impuesto) = Bs 36.452,38",
      ),
    ).toBeVisible();
    // Bs 3.163,60 less the Bs 150; three months of the projection too.
    expect(within(result).getByText("Bs 3.013,60")).toBeVisible();
    expect(
      within(
        within(screen.getByRole("region", { name: "Proyección" })).getByRole(
          "row",
          { name: /3 meses Base/ },
        ),
      ).getByText("Bs 9.040,80"),
    ).toBeVisible();
  });

  it("shows no result it cannot work out, and reads the Nutritionist again", async () => {
    server.use(
      http.get(
        apiUrl(monthResultPath),
        () => new Response(null, { status: 500 }),
      ),
    );
    const { user } = renderAdmin("/informes/simulador");

    expect(
      await screen.findByText(
        "No pudimos cargar el costo de la nutricionista.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("region", { name: "Punto de equilibrio" }),
    ).toBeNull();
    expect(screen.queryByRole("region", { name: "Proyección" })).toBeNull();

    server.use(nutritionistCost(0));
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await quedaria()).toBeVisible();
  });

  it("moves the break-even up when the tax rate rises", async () => {
    const { user } = renderAdmin("/informes/simulador");
    await heading();
    await fill(user, "Clases por semana", "33");
    await fill(user, "Pago por clase a la instructora (Bs)", "65");
    await fill(user, "Costos fijos (Bs)", "21175");

    await fill(user, "Impuestos (%)", "20");

    expect(
      within(
        screen.getByRole("region", { name: "Punto de equilibrio" }),
      ).getByText("Bs 38.087,50"),
    ).toBeVisible();
    const base = within(
      screen.getByRole("region", { name: "Proyección" }),
    ).getByRole("row", { name: /3 meses Base/ });
    expect(within(base).getByText("Bs 4.686")).toBeVisible();
  });

  // FIX-008 (review 2026-10-28): the Client price and Trainer pay were one
  // number, and the Bs 8 per student from the fifth was ignored.
  it("pays the Trainer Bs 8 for each student from the fifth", async () => {
    const { user } = renderAdmin("/informes/simulador");
    await heading();

    await fill(user, "Clientas por clase", "6");

    // Trainer pay is 143 × (Bs 65 + 2 × Bs 8) = Bs 11.583.
    expect(
      screen.getByText(
        "(costos fijos Bs 21.175 + pago a instructoras Bs 11.583 + nutricionista Bs 0) ÷ (1 − 16 % de impuesto) = Bs 38.997,62",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Quedaría al mes" })).getByText(
        "Bs 17.692,40",
      ),
    ).toBeVisible();
  });

  it("hides the page from a role that is not the Administrator", async () => {
    server.use(
      http.get(apiUrl(staffProfilePath), () =>
        jsonResponse({ ...paolaProfile, role: "assistant" }),
      ),
    );
    renderAdmin("/informes/simulador");

    expect(
      await screen.findByText("No tienes permiso para ver esta sección."),
    ).toBeVisible();
    expect(
      screen.queryByRole("textbox", { name: "Clases por semana" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Proyección" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Simulador" }),
    ).not.toBeInTheDocument();
  });
});

describe("Simulador on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(nutritionistCost(0), ...signedInHandlers()));

  it("keeps the figures readable and the tab bar in place of the sidebar", async () => {
    renderAdmin("/informes/simulador");
    expect(await heading()).toBeVisible();
    expect(
      await screen.findByRole("region", { name: "Punto de equilibrio" }),
    ).toBeVisible();
    expect(screen.getByRole("region", { name: "Proyección" })).toBeVisible();
    expect(screen.getByRole("row", { name: /12 meses Alto/ })).toBeVisible();
    expect(
      within(screen.getByRole("navigation", { name: "Secciones" }))
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Inicio", "Horario", "Clientas", "Pagos", "Más"]);
  });
});
