import { cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { notice, noticePage, staffMember } from "../test-support/usability-fixtures";
import {
  mistakePaymentId,
  mistakeReport,
  mistakeReportPath,
  saleMistakeRoutes,
} from "./admin-reviews-fixtures";

jest.setTimeout(30_000);

type Route = (init?: RequestInit) => Response;

// E-D43: «Venta con error» opens from Notificaciones.
async function openMistake(extra: Record<string, Route> = {}) {
  const mistake = notice("sale_mistake_reported", { destinationId: mistakePaymentId });
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse(staffMember("administrator", "Paola Mendoza")),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
    "/api/v1/notifications": () => jsonResponse(noticePage([mistake])),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    ...saleMistakeRoutes(extra),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(await screen.findByTestId("tab-profile", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
  await fireEvent.press(await screen.findByText(mistake.message));
  await screen.findByRole("header", { name: "Venta con error" });
  await screen.findByText("Valentina Rojas");
  return screen;
}

describe("Venta con error (E-D43)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("shows who sold it, the sale and what she wrote, with no action", async () => {
    const screen = await openMistake();

    // D43 draws «‹ Notificaciones»; the notice opens it over Inicio (P0C's
    // destination in the PaymentsTab stack), so the way back names Inicio.
    expect(screen.getByRole("button", { name: /Inicio/ })).toBeOnTheScreen();
    const hero = within(screen.getByTestId("sale-mistake-hero"));
    expect(hero.getByText("Paola Pérez")).toBeOnTheScreen();
    expect(hero.getByText("Avisó el vie 27 nov · 11:05")).toBeOnTheScreen();
    expect(screen.getByLabelText("Clienta: Valentina Rojas")).toBeOnTheScreen();
    expect(screen.getByLabelText("Plan: Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.getByLabelText("Cobrado en efectivo: Bs 476")).toBeOnTheScreen();
    expect(screen.getByLabelText("Vendido: vie 27 nov · 10:20")).toBeOnTheScreen();
    expect(screen.getByText("Lo que escribió")).toBeOnTheScreen();
    // 344u: one line between the facts and her words.
    expect(screen.getByTestId("sale-mistake-reason")).toHaveStyle({
      borderTopWidth: 0,
      marginTop: -10,
    });
    expect(screen.getByText(mistakeReport.report.reason)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Anular/ })).toBeNull();
  });

  it("names the branch that collected it (E-D43)", async () => {
    const screen = await openMistake({
      [mistakeReportPath]: () =>
        jsonResponse({
          ...mistakeReport,
          report: { ...mistakeReport.report, branchName: "Achumani" },
        }),
    });

    expect(screen.getByLabelText("Vendido: vie 27 nov · 10:20 · Achumani")).toBeOnTheScreen();
  });

  it("still says when it was reported when no name comes", async () => {
    const screen = await openMistake({
      [mistakeReportPath]: () =>
        jsonResponse({
          report: { reason: "Monto equivocado", reportedAt: "2026-11-27T15:05:00.000Z" },
        }),
    });

    const hero = within(screen.getByTestId("sale-mistake-hero"));
    expect(hero.getByText("Avisó el vie 27 nov · 11:05")).toBeOnTheScreen();
    expect(hero.queryByText("Paola Pérez")).toBeNull();
  });

  it("keeps the report in a 560 column on a tablet (E-D43T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openMistake();

    expect(screen.getAllByTestId("review-column").at(-1)).toHaveStyle({ maxWidth: 560 });
  });
});
