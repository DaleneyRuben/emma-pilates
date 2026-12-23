import type {
  StudioClosureDto,
  StudioClosurePreviewDto,
} from "@pilates/api-contracts";
import { onlineManager } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { displayCivilDate } from "../components/form/civil-date";
import { addDays, boliviaToday } from "../lib/bolivia-time";
import { centro } from "../test/booking-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import { sessionFormHandlers, sessionsPath } from "../test/schedule-fixtures";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";
import { closedTitle } from "./close-days-words";

const from = addDays(boliviaToday(), 5);
const to = addDays(boliviaToday(), 7);
const path = `/api/v1/administrator/branches/${centro.id}/closures`;
const preview: StudioClosurePreviewDto = {
  closedDays: 3,
  classes: 11,
  bookings: 19,
  evaluations: 0,
  daysToAdd: 3,
  plansGainingDays: 41,
  anotherBranchOpen: false,
};
const message = "Cerramos el vie 16 jul. Por bloqueos. Tu plan gana 3 días.";
const person = (name: string, phone: string | null) => ({
  clientId: name,
  name,
  phone,
  photo: null,
  message,
});
const closure: StudioClosureDto = {
  id: "c1000000-0000-5000-8000-000000000001",
  startsOn: from,
  endsOn: to,
  cancelledClasses: 11,
  returnedBookings: 19,
  cancelledEvaluations: 0,
  daysAdded: 3,
  plansGainingDays: 41,
  unreachedClients: [
    person("Carla Mendoza", "+591 70077007"),
    person("Lucía Fernández", "7007"),
  ],
};

type Sent = { key: string | null; body: unknown };

/** The branch's closures: what was asked and sent, in order. */
function closures(answers: (() => Response)[]) {
  const counted: unknown[] = [];
  const sent: Sent[] = [];
  server.use(
    http.post(apiUrl(`${path}/preview`), async ({ request }) => {
      counted.push(await request.json());
      return jsonResponse(preview);
    }),
    http.post(apiUrl(path), async ({ request }) => {
      sent.push({
        key: request.headers.get("Idempotency-Key"),
        body: await request.json(),
      });
      const answer = answers[sent.length - 1];
      if (answer === undefined) throw new Error("one answer too few");
      return answer();
    }),
  );
  return { counted, sent };
}

async function fill() {
  const { user } = renderAdmin("/horario");
  await user.click(await screen.findByRole("button", { name: "Cerrar días" }));
  const panel = await screen.findByRole("dialog", { name: "Cerrar días" });
  expect(within(panel).getByText(`Sucursal ${centro.name}`)).toBeVisible();
  for (const [label, date] of [
    ["Desde", from],
    ["Hasta", to],
  ] as const) {
    const field = within(panel).getByLabelText(label);
    await user.click(field);
    await user.clear(field);
    await user.paste(displayCivilDate(date));
  }
  await user.selectOptions(within(panel).getByLabelText("Motivo"), "Bloqueos");
  const close = await within(panel).findByRole("button", {
    name: "Cerrar 3 días",
  });
  await waitFor(() => expect(close).toBeEnabled());
  return { user, panel, close };
}

describe("«Cerrar días» on Horario", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
  });

  it("counts, closes once and says whom to write to", async () => {
    const { counted, sent } = closures([() => jsonResponse(closure, 201)]);
    let weeks = 0;
    server.use(
      http.get(apiUrl(sessionsPath), () => {
        weeks += 1;
        return jsonResponse([]);
      }),
    );
    const { user, panel, close } = await fill();
    expect(counted.at(-1)).toEqual({ startsOn: from, endsOn: to });
    expect(within(panel).getByText("Se cancelan 11 clases")).toBeVisible();
    const before = weeks;
    await user.click(close);

    const done = await screen.findByRole("dialog", {
      name: closedTitle(from, to),
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.key).toEqual(expect.any(String));
    expect(sent[0]?.body).toEqual({
      startsOn: from,
      endsOn: to,
      reason: "blockades",
      customReason: null,
      addsDays: true,
    });
    expect(
      within(done).getByText(
        "Se cancelaron 11 clases y 41 planes ganaron 3 días.",
      ),
    ).toBeVisible();
    expect(
      within(done).getByText(
        "Carla y Lucía no reciben avisos en el teléfono. Escríbeles.",
      ),
    ).toBeVisible();
    const link = within(done).getByRole("link", {
      name: "WhatsApp a Carla Mendoza",
    });
    expect(link).toHaveAttribute(
      "href",
      `https://wa.me/59170077007?text=${encodeURIComponent(`Hola, Carla. Te escribimos de Emma Pilates Studio. ${message}`)}`,
    );
    // A phone that cannot be written to is named, without a button.
    expect(within(done).getAllByRole("link")).toHaveLength(1);
    // The week behind is read again.
    await waitFor(() => expect(weeks).toBeGreaterThan(before));

    // The list comes only once: a stray click or key does not lose it.
    expect(
      within(done).getByRole("heading", { name: closedTitle(from, to) }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    const scrim = done.previousElementSibling;
    if (scrim !== null) fireEvent.pointerDown(scrim);
    expect(done).toBeVisible();

    await user.click(within(done).getByRole("button", { name: "Listo" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says only what was done when every phone gets the notice", async () => {
    closures([() => jsonResponse({ ...closure, unreachedClients: [] }, 201)]);
    const { user, close } = await fill();
    await user.click(close);
    const done = await screen.findByRole("dialog", {
      name: closedTitle(from, to),
    });
    expect(within(done).queryByText(/no reciben? avisos/)).toBeNull();
    expect(within(done).queryByRole("list")).toBeNull();
    expect(within(done).getByRole("button", { name: "Listo" })).toBeVisible();
  });

  it("sends the same request again after a lost answer", async () => {
    const { sent, counted } = closures([
      () => problemResponse(500, "unexpected_error"),
      () => jsonResponse(closure, 201),
    ]);
    const { user, panel, close } = await fill();
    await user.click(close);
    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "No pudimos cerrar los días. Inténtalo de nuevo.",
    );
    // It may have closed them: what was said and chosen stays as it was.
    expect(within(panel).getByLabelText("Hasta")).toBeDisabled();
    expect(within(panel).getByLabelText("Días para los planes")).toBeDisabled();
    const before = counted.length;
    act(() => {
      onlineManager.setOnline(false);
      onlineManager.setOnline(true);
    });
    await user.click(close);
    await screen.findByRole("dialog", { name: closedTitle(from, to) });
    expect(sent[1]).toEqual(sent[0]);
    expect(counted).toHaveLength(before);
  });

  it("keeps the dates once sent, even with the calendar open", async () => {
    let answer = () => {};
    const waiting = new Promise<void>((resolve) => {
      answer = resolve;
    });
    closures([]);
    const { user, panel } = await fill();
    server.use(
      http.post(apiUrl(path), async () => {
        await waiting;
        return jsonResponse(closure, 201);
      }),
    );
    await user.click(within(panel).getByLabelText("Hasta"));
    expect(await screen.findByRole("button", { name: "Borrar" })).toBeVisible();
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Borrar" })).toBeNull(),
    );
    expect(within(panel).getByLabelText("Hasta")).toHaveValue(
      displayCivilDate(to),
    );
    answer();
    await screen.findByRole("dialog", { name: closedTitle(from, to) });
  });

  it("stays as sent until the server says yes or why not", async () => {
    const { sent } = closures([
      () => problemResponse(500, "unexpected_error"),
      () => problemResponse(429, "rate_limited"),
      () => jsonResponse(closure, 201),
    ]);
    const { user, panel, close } = await fill();
    for (const times of [1, 2]) {
      await user.click(close);
      await waitFor(() => expect(sent).toHaveLength(times));
      await within(panel).findByRole("alert");
      expect(within(panel).getByLabelText("Hasta")).toBeDisabled();
    }
    await user.click(close);
    await screen.findByRole("dialog", { name: closedTitle(from, to) });
    expect(sent[2]).toEqual(sent[0]);
  });

  it("fails at once without a connection, never closing later", async () => {
    const { sent } = closures([]);
    const { user, panel, close } = await fill();
    server.use(http.post(apiUrl(path), () => HttpResponse.error()));
    act(() => onlineManager.setOnline(false));
    try {
      await user.click(close);
      expect(await within(panel).findByRole("alert")).toHaveTextContent(
        "No pudimos cerrar los días. Inténtalo de nuevo.",
      );
    } finally {
      act(() => onlineManager.setOnline(true));
    }
    expect(sent).toHaveLength(0);
  });

  it("says that the days were closed meanwhile", async () => {
    closures([() => problemResponse(409, "studio_closure_already_closed")]);
    const { user, panel, close } = await fill();
    await user.click(close);
    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "Esos días ya están cerrados.",
    );
    // Another choice starts over.
    await user.selectOptions(within(panel).getByLabelText("Motivo"), "Feriado");
    expect(within(panel).queryByRole("alert")).toBeNull();
  });

  it("says that the chosen days are closed, with nothing to retry", async () => {
    closures([]);
    const { user, panel, close } = await fill();
    server.use(
      http.post(apiUrl(`${path}/preview`), () =>
        problemResponse(409, "studio_closure_already_closed"),
      ),
    );
    const last = within(panel).getByLabelText("Hasta");
    await user.clear(last);
    await user.paste(displayCivilDate(addDays(to, 1)));
    expect(
      await within(panel).findByText("Esos días ya están cerrados."),
    ).toBeVisible();
    expect(
      within(panel).queryByRole("button", { name: "Reintentar" }),
    ).toBeNull();
    expect(close).toBeDisabled();
  });
});

describe("«Cerrar días» for each Role", () => {
  useMockServer();
  it("is not offered to the Coordinator", async () => {
    server.use(...coordinatorHandlers(), ...sessionFormHandlers());
    renderAdmin("/horario");
    expect(
      await screen.findByRole("button", { name: "Nueva clase" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Cerrar días" })).toBeNull();
  });
});

describe("«Cerrar días» on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  it("is a screen of its own that goes back to Horario", async () => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
    closures([]);
    const { panel, user } = await fill();
    await user.click(
      within(panel).getByRole("button", { name: "Volver a Horario" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
