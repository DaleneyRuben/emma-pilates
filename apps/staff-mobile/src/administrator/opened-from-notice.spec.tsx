import { act, cleanup, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  daysOffPath,
  daysOffRoutes,
  olderReview,
  openReview,
  request,
  reviewRoster,
  reviewRoutes,
  reviewSession,
  reviewsPath,
} from "./admin-reviews-fixtures";
import { homeRoutes } from "./salaries/salaries-test-support";

jest.setTimeout(30_000);

type Answer = () => Response | Promise<Response>;
const noticeId = "11111111-1111-4111-8111-111111111111";
// A push only opens a UUID.
const sessionId = "55555555-5555-4555-8555-555555555555";
const settle = (time = 300) => act(async () => new Promise((done) => setTimeout(done, time)));
const list = (items: unknown[]) => () => jsonResponse({ items });

const review = {
  answer: list([{ ...openReview, sessionId }, olderReview]),
  before: list([olderReview]),
  gone: "Esta asistencia ya está resuelta.",
  path: reviewsPath,
  shown: "¿Asistió alguien a esta clase?",
  tap: {
    type: "attendance_review",
    destinationType: "attendance_review",
    destinationId: sessionId,
  },
};
const daysOff = {
  answer: list([request]),
  before: list([]),
  gone: "Este pedido ya no existe.",
  path: daysOffPath,
  shown: "Gabriela Rojas",
  tap: {
    type: "day_off_requested",
    destinationType: "day_off",
    destinationId: request.dayOffId,
  },
};
const cases: [string, typeof review][] = [
  ["an attendance to review", review],
  ["a request for days off", daysOff],
];

/** Inicio already read the list when the notice of something newer is tapped. */
async function openFromNotice({ before, path, tap }: typeof review, answer: Answer) {
  const device = createMemoryPushPlatform();
  let arrived = false;
  const fetcher = routeFetcher({
    ...homeRoutes(),
    ...daysOffRoutes(),
    ...reviewRoutes({
      [`/api/v1/sessions/${sessionId}`]: () => jsonResponse({ ...reviewSession, id: sessionId }),
      [`/api/v1/administrator/sessions/${sessionId}/roster`]: () =>
        jsonResponse({ ...reviewRoster, sessionId }),
    }),
    "PUT /api/v1/notifications/devices/current": () => new Response(null, { status: 204 }),
    [`POST /api/v1/notifications/${noticeId}/read`]: () => new Response(null, { status: 204 }),
    [path]: () => (arrived ? answer() : before()),
  });
  const screen = await render(
    <App
      runtime={createStaffRuntime(fetcher, "administrator", {
        installationIdentifier: () => Promise.resolve("installation-1"),
        pushPlatform: device.platform,
      })}
    />,
  );
  await screen.findByTestId("tab-profile", {}, { timeout: 10_000 });
  await settle();
  arrived = true;
  await act(async () => device.tap({ notificationId: noticeId, ...tap }));
  await settle();
  return screen;
}

// ADR-0035: only the server's answer says that something is over.
describe.each(cases)("%s opened from its notice", (_, notice) => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("does not say it is over while the list is on its way", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const screen = await openFromNotice(notice, () => gate.then(notice.answer));
    expect(screen.queryByText(notice.gone)).toBeNull();

    await act(async () => release());
    expect(await screen.findByText(notice.shown)).toBeOnTheScreen();
  });

  it("asks to try again when there is no signal", async () => {
    const screen = await openFromNotice(notice, () =>
      Promise.reject(new TypeError("Network request failed")),
    );
    expect(screen.queryByText(notice.gone)).toBeNull();
    expect(screen.getAllByRole("button", { name: "Reintentar" }).length).toBeGreaterThan(0);
  });

  it("says it is over once the server answers without it", async () => {
    const screen = await openFromNotice(notice, notice.before);
    await waitFor(() => expect(screen.getByText(notice.gone)).toBeOnTheScreen());
  });
});
