import type { FreezeReviewDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { compactCard } from "../../test/compact-card";
import { freezesPath } from "../../test/home-handlers";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const decidedPath = `${freezesPath}/decided`;

const freeze = (
  id: string,
  clientName: string,
  extra: Partial<FreezeReviewDto> = {},
): FreezeReviewDto => ({
  id,
  clientName,
  clientPhoto: null,
  planName: "Paquete de 12 clases",
  startsOn: "2026-11-10",
  endsOn: "2026-11-16",
  reason: "Viaje",
  state: "requested",
  planEndsOn: "2027-02-05",
  planEndsOnAfter: "2027-02-12",
  decidedAt: null,
  decidedByName: null,
  ...extra,
});

const rowOf = async (name: string) =>
  (await screen.findByText(name)).closest("tr") as HTMLElement;

describe("Pausas: plan end and decided requests (findings 52/53)", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it("shows a pending request's plan end change and its days", async () => {
    server.use(
      http.get(apiUrl(freezesPath), () =>
        jsonResponse([
          freeze("freeze-1", "Valeria Quiroga"),
          freeze("freeze-2", "Daniela Rojas", {
            planEndsOn: undefined,
            planEndsOnAfter: undefined,
          }),
        ]),
      ),
    );
    renderAdmin("/clientas/congelamientos");

    // FIX-091 (W16 A): the row names the end approving produces; the end
    // before it is in the review panel.
    const row = await rowOf("Valeria Quiroga");
    expect(compactCard(row).detail).toBe(
      "Paquete de 12 clasesmar 10 al lun 16 nov · 7 díasVencería vie 12 feb",
    );
    const older = await rowOf("Daniela Rojas");
    expect(compactCard(older).detail).toBe(
      "Paquete de 12 clasesmar 10 al lun 16 nov · 7 días",
    );
  });

  it("switches to the decided requests, with result, plan end and decider", async () => {
    server.use(
      http.get(apiUrl(freezesPath), () => jsonResponse([])),
      http.get(apiUrl(decidedPath), () =>
        jsonResponse([
          freeze("freeze-3", "Valeria Quiroga", {
            state: "approved",
            decidedAt: "2026-11-08T14:15:00.000Z",
            decidedByName: "Paola Mendoza",
          }),
          freeze("freeze-4", "Daniela Rojas", {
            state: "refused",
            planEndsOnAfter: null,
            decidedAt: "2026-11-07T13:00:00.000Z",
            decidedByName: "Paola Mendoza",
          }),
        ]),
      ),
    );
    const { user } = renderAdmin("/clientas/congelamientos");
    expect(
      await screen.findByText("No hay solicitudes pendientes."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Decididas" }));

    const approved = await rowOf("Valeria Quiroga");
    expect(within(approved).getByText("Aprobada")).toBeInTheDocument();
    // 345: the row keeps the Plan, who decided it and what the end became.
    expect(compactCard(approved).detail).toBe(
      "Paquete de 12 clases · mar 10 al lun 16 nov · 7 díasDecidida por Paola Mendoza · dom 8 nov · 10:15 · Vence vie 12 feb (antes vie 5 feb)",
    );
    expect(within(approved).queryByRole("button")).not.toBeInTheDocument();
    const refused = await rowOf("Daniela Rojas");
    expect(within(refused).getByText("Rechazada")).toBeInTheDocument();
    expect(compactCard(refused).detail).toContain(
      "Decidida por Paola Mendoza · sáb 7 nov · 09:00 · Vence vie 5 feb",
    );
    expect(
      screen.queryByRole("button", { name: "Aprobar" }),
    ).not.toBeInTheDocument();
  });

  it("says so when nothing has been decided yet", async () => {
    server.use(
      http.get(apiUrl(freezesPath), () => jsonResponse([])),
      http.get(apiUrl(decidedPath), () => jsonResponse([])),
    );
    const { user } = renderAdmin("/clientas/congelamientos");
    await screen.findByText("No hay solicitudes pendientes.");

    await user.click(screen.getByRole("button", { name: "Decididas" }));

    expect(
      await screen.findByText("Todavía no hay pausas decididas."),
    ).toBeInTheDocument();
  });

  it("lists a pause given for her health and opens her file from it", async () => {
    server.use(
      http.get(apiUrl(freezesPath), () => jsonResponse([])),
      http.get(apiUrl(decidedPath), () =>
        jsonResponse([
          freeze("pause-1", lucia.name, {
            kind: "health",
            clientId: lucia.id,
            reason: "Por salud",
            state: "approved",
            decidedAt: "2026-11-08T14:15:00.000Z",
            decidedByName: "Paola Mendoza",
          }),
        ]),
      ),
      http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse(luciaDetail),
      ),
      acquisitionHandler(),
    );
    const { user } = renderAdmin("/clientas/congelamientos");
    await user.click(await screen.findByRole("button", { name: "Decididas" }));

    const row = await rowOf(lucia.name);
    expect(within(row).getByText("Por salud")).toBeInTheDocument();
    expect(compactCard(row).detail).toContain(
      "La dio Paola Mendoza · dom 8 nov · Vence vie 12 feb (antes vie 5 feb)",
    );
    await user.click(within(row).getByRole("button", { name: lucia.name }));

    expect(
      await screen.findByRole("region", { name: lucia.name }),
    ).toBeInTheDocument();
  });
});
