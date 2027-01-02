import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { emptyPageHandlers } from "../test/page-handlers";
import { pendingBadgeHandler } from "../test/payment-fixtures";
import {
  payrollStaffHandler,
  salaryPage,
  salaryPaymentsPath,
} from "../test/payroll-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";
import { staffPay, staffPayPath } from "../test/staff-pay-fixtures";
import { useNarrowViewport } from "../test/viewport";

const renderShell = (path = "/") => renderAdmin(path);

const destinations = [
  "Inicio",
  "Horario",
  "Clientas",
  "Promociones",
  "Comentarios",
  "Dinero",
  "Estudio",
  "Informes",
  "Ajustes",
];

// Follow-up 345 (RW-marco): the side menu with the open destination's pages
// under it, the search and the Branch over the page, and on the phone the
// tab bar and «Más».
describe("admin shell", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers(), ...emptyPageHandlers()));

  const heading = (name: string | RegExp) =>
    screen.findByRole("heading", { level: 1, name });
  const rail = () => screen.getByRole("navigation", { name: "Secciones" });

  describe("on a desktop browser", () => {
    it("shows the nine destinations in the rail with the current one marked", async () => {
      renderShell("/");
      await heading(/^Buen/);

      expect(
        within(rail())
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(destinations);
      expect(
        within(rail()).getByRole("link", { name: "Inicio" }),
      ).toHaveAttribute("aria-current", "page");
      // «Emma Pilates Studio» heads the menu, then Inicio; no logo image.
      expect(
        within(rail()).queryByRole("img", { name: "Emma Pilates Studio" }),
      ).toBeNull();
      expect(rail().firstElementChild).toHaveTextContent("Emma Pilates Studio");
      expect(within(rail()).getAllByRole("link")[0]).toHaveAccessibleName(
        "Inicio",
      );
      expect(
        screen.queryByRole("button", { name: "Abrir menú" }),
      ).not.toBeInTheDocument();
    });

    it("opens a destination on its first tab and moves between its tabs", async () => {
      const { user, router } = renderShell("/");
      await heading(/^Buen/);

      await user.click(within(rail()).getByRole("link", { name: "Dinero" }));

      await heading("Pagos");
      expect(router.state.location.pathname).toBe("/dinero/pagos");
      expect(
        within(rail()).getByRole("link", { name: "Dinero" }),
      ).toHaveAttribute("aria-current");
      const tabs = screen.getByRole("navigation", {
        name: "Páginas de Dinero",
      });
      expect(
        within(tabs)
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(["Pagos", "Caja", "Sueldos", "Gastos"]);
      expect(within(tabs).getByRole("link", { name: "Pagos" })).toHaveAttribute(
        "aria-current",
        "page",
      );

      await user.click(within(tabs).getByRole("link", { name: "Gastos" }));
      await heading("Gastos");
      expect(
        within(tabs).getByRole("link", { name: "Gastos" }),
      ).toHaveAttribute("aria-current", "page");
    });

    it("keeps the tab marked on its other views and switches between them", async () => {
      server.use(
        http.get(apiUrl(salaryPaymentsPath), () =>
          jsonResponse(salaryPage([])),
        ),
        payrollStaffHandler(),
        http.get(apiUrl("/api/v1/administrator/pay-statements"), () =>
          jsonResponse([]),
        ),
        http.get(apiUrl(staffPayPath), () => jsonResponse(staffPay([]))),
      );
      const { user } = renderShell("/dinero/sueldos/pagados");
      await heading("Sueldos");

      // The page header draws the views, so each look-up reads the current one.
      const views = () =>
        screen.getByRole("navigation", { name: "Vistas de Sueldos" });
      expect(
        within(views())
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(["Personal", "Pagados"]);
      expect(
        within(views()).getByRole("link", { name: "Pagados" }),
      ).toHaveAttribute("aria-current", "page");
      expect(
        within(
          screen.getByRole("navigation", { name: "Páginas de Dinero" }),
        ).getByRole("link", { name: "Sueldos" }),
      ).toHaveAttribute("aria-current", "page");

      await user.click(within(views()).getByRole("link", { name: "Personal" }));

      await heading("Sueldos");
      expect(
        within(views()).getByRole("link", { name: "Personal" }),
      ).toHaveAttribute("aria-current", "page");
    });

    it("draws no tabs where the destination has one page", async () => {
      renderShell("/");
      await heading(/^Buen/);

      expect(
        screen.queryByRole("navigation", { name: /^Páginas de/ }),
      ).not.toBeInTheDocument();
    });

    it("carries the search and the Branch over the page, and the account at the foot of the menu", async () => {
      renderShell("/horario");
      await heading("Horario");

      const topBar = screen.getByRole("banner");
      expect(
        within(topBar).getByRole("combobox", { name: "Buscar una clienta" }),
      ).toHaveAttribute("placeholder", "Buscar una clienta");
      expect(
        await within(topBar).findByRole("button", { name: "Sucursal Centro" }),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("button", { name: "Tu cuenta: Paola Mendoza" }),
      ).toBeInTheDocument();
    });

    it("titles the document after the page and moves focus to the content on navigation, behind a skip link", async () => {
      const { user } = renderShell("/");
      await heading(/^Buen/);
      expect(document.title).toBe("Inicio · Emma Pilates Studio");
      const skip = screen.getByRole("link", { name: "Saltar al contenido" });
      expect(skip).toHaveAttribute("href", "#contenido");
      expect(screen.getByRole("main")).toHaveAttribute("id", "contenido");

      await user.click(within(rail()).getByRole("link", { name: "Horario" }));
      await heading("Horario");

      expect(document.title).toBe("Horario · Clases · Emma Pilates Studio");
      await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
    });

    it("counts what waits on a closed destination, and on its page once open", async () => {
      server.use(pendingBadgeHandler(3));
      const { user } = renderShell("/horario");
      await heading("Horario");

      await user.click(
        await within(rail()).findByRole("link", {
          name: "Dinero, 3 por revisar",
        }),
      );
      await heading("Pagos");
      expect(
        within(
          screen.getByRole("navigation", { name: "Páginas de Dinero" }),
        ).getByRole("link", { name: "Pagos, 3 por revisar" }),
      ).toBeInTheDocument();
      expect(
        within(rail()).getByRole("link", { name: "Dinero" }),
      ).toBeInTheDocument();
    });

    it("shows no count beside Dinero or Estudio when either read fails", async () => {
      server.use(
        http.get(apiUrl("/api/v1/administrator/payments"), () =>
          problemResponse(500, "unexpected_error"),
        ),
        http.get(apiUrl("/api/v1/administrator/supplies"), () =>
          problemResponse(500, "unexpected_error"),
        ),
      );
      renderShell("/");
      await heading(/^Buen/);

      // The retry policy gives a 5xx one more try before the badge gives up.
      await waitFor(
        () => expect(screen.queryByRole("status")).not.toBeInTheDocument(),
        { timeout: 5_000 },
      );
      expect(
        within(rail()).getByRole("link", { name: "Dinero" }),
      ).toHaveTextContent(/^Dinero$/);
      expect(
        within(rail()).getByRole("link", { name: "Estudio" }),
      ).toHaveTextContent(/^Estudio$/);
    });
  });

  describe("on a narrow browser", () => {
    useNarrowViewport();

    const linksOf = (container: HTMLElement) =>
      within(container)
        .getAllByRole("link")
        .map((link) => link.textContent);

    it("moves with the tab bar and lists every other page in «Más»", async () => {
      const { user, router } = renderShell("/");
      await heading(/^Buen/);

      expect(linksOf(rail())).toEqual([
        "Inicio",
        "Horario",
        "Clientas",
        "Pagos",
        "Más",
      ]);
      expect(
        within(rail()).getByRole("link", { name: "Inicio" }),
      ).toHaveAttribute("aria-current", "page");

      await user.click(within(rail()).getByRole("link", { name: "Más" }));
      await heading("Más");
      expect(document.title).toBe("Más · Emma Pilates Studio");
      expect(within(rail()).getByRole("link", { name: "Más" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      const section = (name: string) => screen.getByRole("region", { name });
      expect(linksOf(section("Horario"))).toEqual(["Evaluaciones"]);
      expect(linksOf(section("Clientas"))).toEqual([
        "Para contactar",
        "Pausas",
      ]);
      expect(linksOf(section("Dinero"))).toEqual(["Caja", "Sueldos", "Gastos"]);
      expect(linksOf(section("Ajustes"))).toHaveLength(5);

      await user.click(
        within(section("Estudio")).getByRole("link", { name: "Personal" }),
      );
      await heading("Personal");
      expect(router.state.location.pathname).toBe("/estudio/personal");
      expect(within(rail()).getByRole("link", { name: "Más" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });

    it("switches between a destination's pages under the title only where the boards do", async () => {
      renderShell("/horario");
      await heading("Horario");
      expect(
        linksOf(screen.getByRole("navigation", { name: "Páginas de Horario" })),
      ).toEqual(["Clases", "Evaluaciones"]);
    });

    it("draws no switch on Clientas, whose other pages are in «Más»", async () => {
      renderShell("/clientas");
      await heading("Clientas");
      expect(
        screen.queryByRole("navigation", { name: /^Páginas de/ }),
      ).not.toBeInTheDocument();
      expect(
        within(rail()).getByRole("link", { name: "Clientas" }),
      ).toHaveAttribute("aria-current", "page");
    });

    it("asks before logging out from «Más»", async () => {
      const { user } = renderShell("/mas");
      await heading("Más");
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
      expect(
        await screen.findByRole("alertdialog", { name: "¿Cerrar sesión?" }),
      ).toBeInTheDocument();
    });

    it("searches on a screen of its own, with the way back to the page", async () => {
      const { user } = renderShell("/horario");
      await heading("Horario");
      await user.click(
        screen.getByRole("button", { name: "Buscar una clienta" }),
      );
      const search = await screen.findByRole("dialog", {
        name: "Buscar una clienta",
      });
      expect(
        within(search).getByRole("combobox", { name: "Buscar una clienta" }),
      ).toBeInTheDocument();
      await user.click(
        within(search).getByRole("button", { name: "Volver a Horario" }),
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("opens Inicio for the phone's «Más» on a desktop browser", async () => {
    const { router } = renderShell("/mas");
    await heading(/^Buen/);
    expect(router.state.location.pathname).toBe("/");
  });
});
