import { act, fireEvent, screen } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, problemResponse, server, useMockServer } from "../test/msw";
import { emptyPageHandlers } from "../test/page-handlers";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";

const automatic = "x-pilates-automatic-request";
const minute = 60_000;

const settle = () =>
  act(async () => {
    await new Promise((done) => setTimeout(done, 60));
  });

// ADR-0030: thirty minutes without use end the session, and the lists the
// page reads by itself every minute are not use.
describe("an open page nobody uses", () => {
  useMockServer();

  let seen: { path: string; automatic: boolean }[] = [];
  const pass = async (minutes: number) => {
    for (let passed = 0; passed < minutes; passed += 1) {
      act(() => jest.advanceTimersByTime(minute));
      await settle();
    }
  };

  beforeEach(() => {
    seen = [];
    jest.useFakeTimers({
      doNotFake: [
        "hrtime",
        "nextTick",
        "performance",
        "queueMicrotask",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "requestIdleCallback",
        "cancelIdleCallback",
        "setImmediate",
        "clearImmediate",
        "setTimeout",
        "clearTimeout",
      ],
    });
    server.use(...signedInHandlers(), ...emptyPageHandlers());
    server.events.on("request:start", ({ request }) => {
      seen.push({
        path: new URL(request.url).pathname,
        automatic: request.headers.get(automatic) === "true",
      });
    });
  });
  afterEach(() => {
    server.events.removeAllListeners("request:start");
    jest.useRealTimers();
  });

  const open = async () => {
    const view = renderAdmin("/horario/nutricion");
    await view.user.click(
      await screen.findByRole("heading", { level: 1, name: "Evaluaciones" }),
    );
    await settle();
    return view;
  };

  it("marks what it reads on its own, and only that", async () => {
    await open();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((request) => request.automatic)).toEqual([]);

    seen = [];
    await pass(3);
    expect(new Set(seen.map(({ path }) => path))).toEqual(
      new Set([
        "/api/v1/administrator/contact-alerts",
        "/api/v1/administrator/unfinished-purchases",
        "/api/v1/administrator/first-class",
      ]),
    );
    expect(seen.filter((request) => !request.automatic)).toEqual([]);
  });

  it("marks nothing of what the Administrator asks for afterwards", async () => {
    const { user } = await open();
    await pass(3);

    seen = [];
    await user.click(screen.getByRole("link", { name: /^Clientas/ }));
    await settle();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((request) => request.automatic)).toEqual([]);
  });

  it("takes somebody reading with the wheel for present", async () => {
    await open();
    await pass(3);

    seen = [];
    act(() => jest.advanceTimersByTime(minute - 1_000));
    fireEvent.wheel(screen.getByRole("heading", { level: 1 }));
    act(() => jest.advanceTimersByTime(1_000));
    await settle();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((request) => request.automatic)).toEqual([]);
  });

  it("leaves for Login by itself once the session ends", async () => {
    await open();
    await pass(2);
    server.use(
      http.get(apiUrl("/api/v1/*"), () =>
        problemResponse(401, "authentication_required"),
      ),
    );
    await pass(1);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Inicia sesión" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tu sesión terminó. Vuelve a iniciar sesión."),
    ).toBeInTheDocument();
  });
});
