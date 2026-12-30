import type { AssistantClientBookingDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { delay, http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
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
import { useNarrowViewport } from "../../test/viewport";

const booking = (
  startsAt: string,
  classTypeName: string,
  kind: "booking" | "waitlist" = "booking",
): AssistantClientBookingDto => ({
  kind,
  ...(kind === "booking"
    ? { bookingId: `b-${startsAt}` }
    : { waitlistEntryId: `w-${startsAt}` }),
  sessionId: `s-${startsAt}`,
  branchId: "b1000000-0000-5000-8000-000000000001",
  classTypeName,
  trainerName: "Daniela Ortiz",
  trainerPhoto: null,
  branchName: "Achumani",
  startsAt,
  endsAt: startsAt,
  capacity: 12,
  bookedCount: 4,
  attendeeInitials: [],
  actionable: true,
});

const bookingsPath = apiUrl(`/api/v1/assistant/clients/${lucia.id}/bookings`);
const founder = { ...lucia, founderNumber: 3, clientSince: "2026-11-05" };

const serve = (bookings: () => Response | Promise<Response>) => {
  server.use(
    acquisitionHandler(),
    http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([founder]))),
    http.get(apiUrl(`${clientsPath}/:clientId`), () =>
      jsonResponse(luciaDetail),
    ),
    http.get(bookingsPath, bookings),
  );
};

const openFile = async (role: "region" | "dialog" = "region") => {
  const rendered = renderAdmin("/clientas");
  await rendered.user.click(
    await screen.findByRole("button", { name: lucia.name }),
  );
  const panel = await screen.findByRole(role, { name: lucia.name });
  return { ...rendered, panel };
};

const nextClass = async (panel: HTMLElement) =>
  within(await within(panel).findByRole("region", { name: "Próxima clase" }));

// 345, owner's answer of 2026-12-22: the file says her next class and her
// Fundadora number, as the boards draw them.
describe("«Próxima clase» in the Client's file", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it("shows the first class she has booked, not the waitlist", async () => {
    serve(() =>
      jsonResponse([
        booking("2026-11-27T13:00:00.000Z", "Barre", "waitlist"),
        booking("2026-11-30T13:00:00.000Z", "Mat Pilates"),
        booking("2026-11-28T13:00:00.000Z", "Reformer Pilates"),
      ]),
    );
    const { panel, user } = await openFile();
    const block = await nextClass(panel);
    const row = await block.findByRole("button");
    expect(row).toHaveTextContent("09:00");
    expect(row).toHaveTextContent("Reformer Pilates · sáb 28 nov");
    expect(row).toHaveTextContent("Daniela Ortiz · Sucursal Achumani");
    expect(block.queryByText(/Barre|Mat Pilates/)).not.toBeInTheDocument();

    await user.click(row);
    expect(
      within(panel).getByRole("tab", { name: "Reservas" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  it("says when she has none booked", async () => {
    serve(() =>
      jsonResponse([booking("2026-11-27T13:00:00.000Z", "Barre", "waitlist")]),
    );
    const { panel } = await openFile();
    const block = await nextClass(panel);
    expect(
      await block.findByText("No tiene clases reservadas."),
    ).toBeInTheDocument();
  });

  it("waits and fails on its own, without the rest of the file", async () => {
    let fail = true;
    serve(async () => {
      await delay(50);
      return fail ? jsonResponse({}, 500) : jsonResponse([]);
    });
    const { panel, user } = await openFile();
    const block = await nextClass(panel);
    expect(
      block.getByRole("status", { name: "Cargando su próxima clase…" }),
    ).toBeInTheDocument();
    expect(
      await block.findByText(/No pudimos cargar su próxima clase/),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("region", { name: "Referidos" }),
    ).toBeInTheDocument();

    fail = false;
    await user.click(block.getByRole("button", { name: "Reintentar" }));
    expect(
      await block.findByText("No tiene clases reservadas."),
    ).toBeInTheDocument();
  });

  it("stays until the last day of her Plan", async () => {
    serve(() =>
      jsonResponse([booking("2026-11-28T13:00:00.000Z", "Reformer Pilates")]),
    );
    server.use(
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse({
          ...luciaDetail,
          subscription: {
            ...luciaDetail.subscription,
            status: "expiring_soon",
          },
        }),
      ),
    );
    const { panel } = await openFile();
    expect(
      await within(panel).findByText("Reformer Pilates · sáb 28 nov"),
    ).toBeInTheDocument();
  });

  it("is left out when she has no Plan", async () => {
    serve(() => jsonResponse([]));
    server.use(
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse({ ...luciaDetail, subscription: { status: "none" } }),
      ),
    );
    const { panel } = await openFile();
    await within(panel).findByText("Sin plan activo");
    expect(within(panel).queryByText("Próxima clase")).not.toBeInTheDocument();
  });

  it("heads the file with her Fundadora number", async () => {
    serve(() => jsonResponse([]));
    const { panel } = await openFile();
    expect(
      within(panel).getByText("Fundadora n.º 3 · clienta desde jue 5 nov"),
    ).toBeInTheDocument();
  });

  describe("on the phone", () => {
    useNarrowViewport();

    it("says the same to the Coordinator", async () => {
      server.use(...coordinatorHandlers());
      serve(() =>
        jsonResponse([booking("2026-11-28T13:00:00.000Z", "Reformer Pilates")]),
      );
      const { panel } = await openFile("dialog");
      expect(
        await within(panel).findByText("Reformer Pilates · sáb 28 nov"),
      ).toBeInTheDocument();
      expect(
        within(panel).getByText("Fundadora n.º 3 · clienta desde jue 5 nov"),
      ).toBeInTheDocument();
    });
  });
});
