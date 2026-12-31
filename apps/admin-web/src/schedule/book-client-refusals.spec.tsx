import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import { clientPage, clientRow, clientsPath } from "../test/people-fixtures";
import { bookingsPath, roster, rosterPath } from "../test/roster-fixtures";
import {
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import { classPanelName } from "../test/class-panel";

const mariana = clientRow("Mariana Peña");

const refuseWith = (status: number, code: string, detail?: string) =>
  server.use(
    http.post(apiUrl(bookingsPath(mondayReformer.id)), () =>
      problemResponse(status, code, { detail }),
    ),
  );

// Picks Mariana in «Reservar a una clienta» and confirms the booking.
const confirmMariana = async () => {
  const view = renderAdmin(`/horario?week=${nextMonday}`);
  await view.user.click(
    await screen.findByRole("button", { name: /Reformer Pilates, 07:00/ }),
  );
  const detail = await screen.findByRole("region", { name: classPanelName });
  await view.user.click(
    await within(detail).findByRole("button", {
      name: "Reservar a una clienta",
    }),
  );
  const panel = await screen.findByRole("region", {
    name: "Reservar a una clienta",
  });
  await view.user.type(
    within(panel).getByRole("searchbox", { name: "Buscar clienta" }),
    "Ma",
  );
  await view.user.click(
    await within(panel).findByRole("button", {
      name: `Elegir a ${mariana.name}`,
    }),
  );
  await view.user.click(
    within(panel).getByRole("button", { name: "Confirmar la reserva" }),
  );
  return { ...view, panel };
};

// Follow-ups 337i and 337j (Option A): a refusal the Administrator cannot fix
// here is said once in a neutral line, with one outlined «Elegir otra clase»
// and no grey «Confirmar la reserva»; red stays for a failure a retry fixes.
describe("A refused booking from Horario", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...sessionFormHandlers(), ...signedInHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse([mondayReformer])),
      http.get(apiUrl(rosterPath(mondayReformer.id)), () =>
        jsonResponse(roster(mondayReformer.id, ["Ana Quiroga"])),
      ),
      http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([mariana]))),
    );
  });

  it("says the reason once in a neutral line and offers only «Elegir otra clase»", async () => {
    refuseWith(409, "booking_overlap");
    const { panel, user } = await confirmMariana();

    expect(await within(panel).findByRole("status")).toHaveTextContent(
      "Mariana Peña ya tiene otra clase a esa hora.",
    );
    expect(within(panel).queryByRole("alert")).toBeNull();
    expect(
      within(panel).queryByRole("button", { name: "Confirmar la reserva" }),
    ).toBeNull();
    expect(
      within(panel).queryByText(
        "La reserva usa una clase de su plan y le llega el aviso como si reservara ella.",
      ),
    ).toBeNull();

    // Review of PR 455: another class, so the panel closes back to the week.
    await user.click(
      within(panel).getByRole("button", { name: "Elegir otra clase" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("region", { name: "Reservar a una clienta" }),
      ).toBeNull(),
    );
    expect(
      screen.getByRole("button", { name: /Reformer Pilates, 07:00/ }),
    ).toBeInTheDocument();
  });

  // RW-horario-reservar-confirmar (337i): the board's words for no classes left.
  it("says the client has no classes left in her plan", async () => {
    refuseWith(409, "no_eligible_subscription");
    const { panel } = await confirmMariana();

    expect(await within(panel).findByRole("status")).toHaveTextContent(
      /^Mariana Peña no tiene clases disponibles en su plan\.$/,
    );
  });

  // Audit V02-05: she has classes left; her plan ends before this one.
  it("says the day her plan ends when that is the reason", async () => {
    refuseWith(
      409,
      "no_eligible_subscription",
      "No eligible Subscription: the Plan ends on 2026-11-27",
    );
    const { panel } = await confirmMariana();

    expect(await within(panel).findByRole("status")).toHaveTextContent(
      /^El plan de Mariana Peña termina el vie 27 nov\.$/,
    );
    expect(
      within(panel).getByRole("button", { name: "Elegir otra clase" }),
    ).toBeVisible();
  });

  // The rule's own reason, never «Inténtalo de nuevo»: a retry cannot fix it.
  it.each([
    [
      "guest_pass_last_place",
      "Una clase de invitada no puede tomar el último lugar.",
    ],
    ["guest_pass_already_used", "Mariana Peña ya usó su clase de invitada."],
    ["subscription_paused", "Falta regularizar su pago."],
  ])("gives the reason of %s", async (code, reason) => {
    refuseWith(409, code);
    const { panel } = await confirmMariana();

    expect(await within(panel).findByRole("status")).toHaveTextContent(reason);
    expect(within(panel).queryByRole("alert")).toBeNull();
  });

  it("says the class filled up without pointing to the waiting list", async () => {
    refuseWith(409, "session_full");
    const { panel } = await confirmMariana();

    expect(await within(panel).findByRole("status")).toHaveTextContent(
      /^La clase se llenó mientras elegías\.$/,
    );
    // RW-horario-reservar-rechazada: the boards' white «aviso» led by the info glyph.
    expect(within(panel).getByRole("status")).toHaveAttribute(
      "data-notice",
      "neutral",
    );
    expect(within(panel).getByRole("status")).toHaveAttribute(
      "data-icon",
      "info",
    );
    expect(
      within(panel).getByRole("button", { name: "Elegir otra clase" }),
    ).toBeInTheDocument();
  });

  it("keeps a failure red with «Confirmar la reserva» to try again", async () => {
    refuseWith(500, "internal_error");
    const { panel } = await confirmMariana();

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "No pudimos reservar. Inténtalo de nuevo.",
    );
    expect(
      within(panel).getByRole("button", { name: "Confirmar la reserva" }),
    ).toBeEnabled();
    expect(
      within(panel).queryByRole("button", { name: "Elegir otra clase" }),
    ).toBeNull();
  });
});
