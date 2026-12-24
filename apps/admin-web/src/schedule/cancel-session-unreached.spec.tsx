import {
  cancelledClassMessage,
  type UnreachedClientDto,
} from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaInstant, boliviaToday } from "../lib/bolivia-time";
import { classPanelName, openPanelTab } from "../test/class-panel";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
  wednesdayMat,
  weekSessions,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";

const client = (
  name: string,
  phone: string | null,
  guest = false,
): UnreachedClientDto => ({ clientId: name, guest, name, phone, photo: null });
const carla = client("Carla Mendoza", "+591 70077007");
const rosa = client("Rosa Salinas", "+591 70061234", true);

/** The week as the server gives it once the class is cancelled. */
const cancelledMat = {
  ...wednesdayMat,
  bookedCount: 0,
  waitlistCount: 0,
  cancellation: {
    cause: "studio",
    cancelledAt: boliviaInstant(boliviaToday(), "16:40"),
    bookedCount: 10,
  },
};

async function cancelMat(
  answer: Record<string, unknown>,
  role: "dialog" | "region" = "region",
) {
  let cancelled = false;
  server.use(
    http.get(apiUrl(sessionsPath), () =>
      jsonResponse(
        weekSessions.map((session) =>
          cancelled && session.id === wednesdayMat.id ? cancelledMat : session,
        ),
      ),
    ),
    http.post(apiUrl(`${sessionsPath}/${wednesdayMat.id}/cancel`), () => {
      cancelled = true;
      return jsonResponse(answer, 201);
    }),
  );
  const { user } = renderAdmin(`/horario?week=${nextMonday}`);
  if (role === "dialog") {
    await user.click(await screen.findByRole("tab", { name: /^Mié/ }));
  }
  await user.click(
    await screen.findByRole("button", { name: /Mat Pilates, 16:00/ }),
  );
  const panel = await screen.findByRole(role, { name: classPanelName });
  await openPanelTab(user, panel, "Editar");
  await user.click(
    within(panel).getByRole("button", { name: "Cancelar esta clase" }),
  );
  await user.click(
    await screen.findByRole("button", { name: "Sí, cancelar la clase" }),
  );
  return user;
}

const writeTo = (name: string) =>
  screen.getByRole("link", { name: `WhatsApp a ${name}` });

// Idea 7 (owner, 2026-12-23): the cancelled class says whom to write to.
describe("Clase cancelada: the clients whose phone gets no notice", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
  });

  it("stays open with each one and WhatsApp with its message", async () => {
    const user = await cancelMat({
      affectedBookings: 10,
      unreachedClients: [carla, rosa],
    });

    expect(
      await screen.findByText(
        "Carla y Rosa no reciben avisos en el teléfono. Escríbeles.",
      ),
    ).toBeInTheDocument();
    const panel = screen.getByRole("region", { name: /^Mat Pilates · / });
    expect(within(panel).getByText("Clase cancelada")).toBeInTheDocument();
    expect(
      within(panel).getByText(
        "La canceló el estudio hoy a las 16:40. Las clientas que reservaron recuperaron su clase.",
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText("10 de 10 al cancelarse"),
    ).toBeInTheDocument();
    expect(within(panel).getByText("🇧🇴 +591 70077007")).toBeInTheDocument();
    expect(screen.queryByText(/reservas vuelven a su plan/)).toBeNull();

    expect(writeTo("Carla Mendoza")).toHaveAttribute(
      "href",
      `https://wa.me/59170077007?text=${encodeURIComponent(cancelledClassMessage(carla, wednesdayMat.startsAt))}`,
    );
    expect(writeTo("Carla Mendoza")).toHaveAttribute("target", "_blank");
    expect(
      decodeURIComponent(writeTo("Rosa Salinas").getAttribute("href") ?? ""),
    ).toMatch(/Tu clase de invitada sigue disponible\.$/);

    // Closed and opened again, the names are still there.
    await user.click(within(panel).getByRole("button", { name: "Cerrar" }));
    await user.click(
      await screen.findByRole("button", {
        name: /Mat Pilates, 16:00, .*Cancelada por el estudio/,
      }),
    );
    expect(writeTo("Carla Mendoza")).toBeInTheDocument();
  });

  it("names a phone it cannot write to, without a button", async () => {
    await cancelMat({
      affectedBookings: 10,
      unreachedClients: [
        carla,
        rosa,
        client("Lucía Fernández", "7006"),
        client("Julia Flores", null),
      ],
    });

    expect(
      await screen.findByText(
        "4 clientas no reciben avisos en el teléfono. Escríbeles.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Celular incompleto")).toBeInTheDocument();
    expect(screen.getByText("Sin teléfono")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /^WhatsApp a / })).toHaveLength(
      2,
    );
  });

  it.each([
    ["every phone gets the notice", { unreachedClients: [] }],
    ["an older server does not say", {}],
  ])("closes with the short message when %s", async (_name, more) => {
    await cancelMat({ affectedBookings: 8, ...more });

    expect(await screen.findByRole("status")).toHaveTextContent(
      /^Clase cancelada: 8 reservas vuelven a su plan\.$/,
    );
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: /^Mat Pilates/ })).toBeNull(),
    );
  });
});

describe("¿Cancelar esta clase?", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
  });

  const confirm = async (extra: Partial<typeof wednesdayMat> = {}) => {
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([{ ...wednesdayMat, ...extra }]),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(
      await screen.findByRole("button", { name: /Mat Pilates, 16:00/ }),
    );
    const panel = await screen.findByRole("region", { name: classPanelName });
    await openPanelTab(user, panel, "Editar");
    await user.click(
      within(panel).getByRole("button", { name: "Cancelar esta clase" }),
    );
    return user;
  };

  // The names come once: nobody leaves for another class before they arrive.
  it("stays until the answer arrives", async () => {
    let answer = () => {};
    const waiting = new Promise<void>((resolve) => (answer = resolve));
    server.use(
      http.post(
        apiUrl(`${sessionsPath}/${wednesdayMat.id}/cancel`),
        async () => {
          await waiting;
          return jsonResponse(
            { affectedBookings: 10, unreachedClients: [carla] },
            201,
          );
        },
      ),
    );
    const user = await confirm();
    await user.click(
      await screen.findByRole("button", { name: "Sí, cancelar la clase" }),
    );
    await user.keyboard("{Escape}");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    answer();

    expect(
      await screen.findByRole("link", { name: "WhatsApp a Carla Mendoza" }),
    ).toBeInTheDocument();
  });

  it.each([
    [0, "El aviso queda en su app."],
    [1, "El aviso queda en su app y en la de la persona en lista de espera."],
    [
      2,
      "El aviso queda en su app y en la de las 2 personas en lista de espera.",
    ],
  ])("speaks of a single booking with %d waiting", async (waiting, words) => {
    await confirm({ bookedCount: 1, waitlistCount: waiting });

    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      `la clienta recupera su clase, aunque falten menos de 2 h 30. ${words} No se puede deshacer.`,
    );
  });
});

describe("Clase cancelada on a phone", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
  });

  it("shows the same list on its own screen", async () => {
    await cancelMat(
      { affectedBookings: 10, unreachedClients: [carla] },
      "dialog",
    );

    const screenOfClass = await screen.findByRole("dialog", {
      name: "Clase cancelada",
    });
    expect(
      within(screenOfClass).getByText(
        "Carla no recibe avisos en el teléfono. Escríbele.",
      ),
    ).toBeInTheDocument();
    expect(writeTo("Carla Mendoza")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(screenOfClass).getByRole("heading", { name: "Clase cancelada" }),
      ).toHaveFocus(),
    );
  });
});
