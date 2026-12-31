import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { notice, noticePage } from "../test-support/usability-fixtures";
import { homeRoutes } from "./salaries/salaries-test-support";
import { openReview as reviewInDoubt, reviewRoutes, reviewsPath } from "./admin-reviews-fixtures";

jest.setTimeout(30_000);

type Route = (init?: RequestInit) => Response;

// E-D31 → D41: «Resuelve N asistencias antes de aprobar» + «Ver» opens the list.
async function openReviews(extra: Record<string, Route> = {}) {
  const fetcher = routeFetcher(homeRoutes(reviewRoutes(extra)));
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  const notice = within(await screen.findByTestId("salaries-review-notice"));
  await fireEvent.press(notice.getByRole("button", { name: "Ver" }));
  await screen.findByRole("header", { name: "Asistencia por revisar" });
  return { fetcher, screen };
}

async function openReview(extra: Record<string, Route> = {}) {
  const opened = await openReviews(extra);
  await fireEvent.press(
    await opened.screen.findByRole("button", { name: /^Mat Pilates · jue 26 nov · 18:00/ }),
  );
  await opened.screen.findByRole("header", { name: "Clase" });
  await opened.screen.findByText("Isabel Arce");
  return opened;
}

describe("Asistencia por revisar (E-D41/D41a)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lists the classes still in review, newest first, with what each side marked", async () => {
    const { screen } = await openReviews();

    const rows = await screen.findAllByTestId(/^attendance-review-row-/);
    expect(rows.map((row) => row.props.testID)).toEqual([
      "attendance-review-row-review-mat",
      "attendance-review-row-review-reformer",
    ]);
    const first = within(rows[0]);
    expect(first.getByText("Mat Pilates · jue 26 nov · 18:00")).toBeOnTheScreen();
    expect(first.getByText("Daniela Ortiz · marcó 2 · recepción 0")).toBeOnTheScreen();
    expect(screen.getByText("Camila Rojas · marcó 2 · recepción 0")).toBeOnTheScreen();
    // An answered review is not drawn on D41.
    expect(screen.queryByText(/^Cadillac/)).toBeNull();
  });

  it("says when nothing waits for a review, opened from a notice", async () => {
    const reviewNotice = notice("attendance_review", { destinationId: null });
    const fetcher = routeFetcher(
      homeRoutes(
        reviewRoutes({
          [reviewsPath]: () => jsonResponse({ items: [] }),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
          "/api/v1/notifications": () => jsonResponse(noticePage([reviewNotice])),
        }),
      ),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(await screen.findByTestId("tab-profile", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
    await fireEvent.press(await screen.findByText(reviewNotice.message));

    expect(await screen.findByText("No hay asistencias por revisar.")).toBeOnTheScreen();
  });

  it("shows the class, the Trainer's marks and the question (E-D41a)", async () => {
    const { screen } = await openReview();

    expect(screen.getByRole("button", { name: /Asistencia por revisar/ })).toBeOnTheScreen();
    const hero = within(screen.getByTestId("attendance-review-hero"));
    expect(hero.getByText("Jue 26 nov · 18:00")).toBeOnTheScreen();
    expect(hero.getByText("Mat Pilates")).toBeOnTheScreen();
    expect(hero.getByText("Daniela Ortiz · Achumani · 3/8 reservas")).toBeOnTheScreen();
    expect(screen.getByText("Lo que marcó Daniela")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("attendance-review-mark-b-isabel")).getByText("Asistió"),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("attendance-review-mark-b-lucia")).getByText("Faltó"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Recepción no registró ninguna llegada.")).toBeOnTheScreen();
    expect(screen.getByText("¿Asistió alguien a esta clase?")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Sí, asistió alguien" })).toBeOnTheScreen();
    expect(screen.getByText("Se le paga la clase completa, según las reservas.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "No asistió nadie" })).toBeOnTheScreen();
    expect(screen.getByText("Se le paga la mitad (50 %).")).toBeOnTheScreen();
  });

  it("says what is left to pay when half of the class was already paid (V03-07 A)", async () => {
    const { screen } = await openReview({
      [reviewsPath]: () =>
        jsonResponse({ items: [{ ...reviewInDoubt, halfPaidMissingCentavos: 3250 }] }),
    });

    expect(
      screen.getByText("Ya se pagó la mitad: faltan Bs 32,50, que se pagan aparte."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Ya se pagó la mitad: no falta nada.")).toBeOnTheScreen();
    expect(screen.queryByText(/^Se le paga/)).toBeNull();
  });

  it("answers «Sí, asistió alguien» and goes back to the list", async () => {
    const answer = jest.fn<Response, [RequestInit?]>(() => new Response(null, { status: 204 }));
    const { screen } = await openReview({
      "PUT /api/v1/administrator/attendance-reviews/review-mat/answer": answer,
    });

    await fireEvent.press(screen.getByRole("button", { name: "Sí, asistió alguien" }));

    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(answer.mock.calls[0]?.[0]?.body))).toEqual({
      answer: "someone_attended",
    });
    expect(await screen.findByRole("header", { name: "Asistencia por revisar" })).toBeOnTheScreen();
  });

  it("answers «No asistió nadie»", async () => {
    const answer = jest.fn<Response, [RequestInit?]>(() => new Response(null, { status: 204 }));
    const { screen } = await openReview({
      "PUT /api/v1/administrator/attendance-reviews/review-mat/answer": answer,
    });

    await fireEvent.press(screen.getByRole("button", { name: "No asistió nadie" }));

    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(answer.mock.calls[0]?.[0]?.body))).toEqual({
      answer: "nobody_attended",
    });
  });

  it("says in red when the answer could not be saved, and stays", async () => {
    const { screen } = await openReview({
      "PUT /api/v1/administrator/attendance-reviews/review-mat/answer": () =>
        jsonResponse({ code: "attendance_review_paid" }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Sí, asistió alguien" }));

    expect(await screen.findByText("El sueldo de esta clase ya se pagó.")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Clase" })).toBeOnTheScreen();
  });

  it("keeps the review in a 560 column on a tablet (E-D41T/D41aT)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openReview();

    expect(screen.getAllByTestId("review-column").at(-1)).toHaveStyle({ maxWidth: 560 });
  });
});
