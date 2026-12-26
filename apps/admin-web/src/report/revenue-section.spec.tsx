import { render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http } from "msw";
import { boliviaMonth } from "../lib/bolivia-time";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { emptyRevenueReport, revenueReportPath } from "../test/report-fixtures";
import { RevenueSection } from "./revenue-section";

const renderSection = (branchName?: string, month = "2026-10") => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RevenueSection month={month} branchName={branchName} />
    </QueryClientProvider>,
  );
};

// Walkthrough finding 107 (g): the accrued revenue is the studio's, so beside
// one Branch's report it says so instead of passing for that Branch's.
describe("STU-002 Planes ya pagados beside one Branch", () => {
  useMockServer();
  beforeEach(() => {
    server.use(
      http.get(apiUrl(revenueReportPath), () =>
        jsonResponse({ ...emptyRevenueReport, cashCentavos: 673_950 }),
      ),
    );
  });

  it("labels the figures as the whole studio's when a Branch is chosen", async () => {
    renderSection("Achumani");

    const section = await screen.findByRole("region", {
      name: "Planes ya pagados",
    });
    expect(
      await within(section).findByText(
        "Todo el estudio, no solo Achumani: no se separa por sucursal.",
      ),
    ).toBeVisible();
    // The accountant's rows are the studio's too, under the Branch's own.
    const whole =
      "Todo el estudio, no solo Achumani: no se separa por sucursal.";
    for (const [name, counts] of [
      ["Caja", "Pagos confirmados en octubre."],
      ["Devengado", "Días de plan ya pasados en el mes, más evaluaciones."],
      ["Diferido", "Días de plan cobrados que todavía faltaban."],
    ] as const) {
      expect(screen.getByText(name).parentElement).toHaveTextContent(
        `${counts} ${whole}`,
      );
    }
  });

  it("reads the month the report's Hasta falls in, with no stepper of its own (FIX-088)", async () => {
    const asked: string[] = [];
    server.use(
      http.get(apiUrl(revenueReportPath), ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("month") ?? "");
        return jsonResponse(emptyRevenueReport);
      }),
    );
    renderSection();

    expect(
      await screen.findByText("Pagos confirmados en octubre."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mes anterior" })).toBeNull();
    expect(asked).toEqual(["2026-10"]);
  });

  it("speaks of a past month in the past, and of this one in the present", async () => {
    const { unmount } = renderSection();
    expect(
      await screen.findByRole("region", {
        name: "Te pagaron por días que faltaban",
      }),
    ).toBeVisible();
    expect(
      screen.getByText("Días de plan cobrados que todavía faltaban."),
    ).toBeInTheDocument();
    unmount();

    renderSection(undefined, boliviaMonth());
    expect(
      await screen.findByRole("region", {
        name: "Te pagaron por días que faltan",
      }),
    ).toBeVisible();
    expect(
      screen.getByText("Días de plan cobrados que todavía faltan."),
    ).toBeInTheDocument();
  });

  it("adds no label for every Branch", async () => {
    renderSection();

    expect(await screen.findByText("Bs 6.739,50")).toBeInTheDocument();
    expect(screen.queryByText(/Todo el estudio/)).toBeNull();
  });
});
