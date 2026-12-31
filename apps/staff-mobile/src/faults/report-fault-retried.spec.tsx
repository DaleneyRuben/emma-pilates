import { cleanup, fireEvent } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import { openReport, routes, unit, unitType } from "../trainer/report-fault-fixtures";
import { openFaultFromProfile, profileFaultRoutes } from "./fault-profile-fixtures";

jest.setTimeout(60_000);

type Answer = "lost" | number;

/** The server's answers to each report, in order. */
const answers = (...list: Answer[]) => {
  return () => {
    const answer = list.shift() ?? 201;
    if (answer === "lost") throw new TypeError("Network request failed");
    return answer === 201
      ? jsonResponse({ id: "issue-1" }, 201)
      : jsonResponse({ code: "refused", status: answer }, answer);
  };
};

const sentKeys = (fetcher: ReturnType<typeof routeFetcher>) =>
  fetcher.mock.calls
    .filter(([input]) => String(input).endsWith("/equipment-issues"))
    .map(([, init]) => new Headers((init as RequestInit).headers).get("idempotency-key"));

const fromProfile = async (post: () => Response) => {
  const fetcher = routeFetcher(profileFaultRoutes("assistant", ["Achumani"], post));
  return { fetcher, screen: await openFaultFromProfile(fetcher, "assistant") };
};
const fromClass = async (post: () => Response) => {
  const reformers = unitType("Reformer", [unit("Reformer", 3), unit("Reformer", 4)]);
  const fetcher = routeFetcher(routes([reformers], post));
  return { fetcher, screen: await openReport(fetcher) };
};

type Screen = Awaited<ReturnType<typeof openReport>>;
const describeFault = (screen: Screen, text: string) =>
  fireEvent.changeText(screen.getByLabelText("¿Qué pasó?"), text);
const send = (screen: Screen) =>
  fireEvent.press(screen.getByRole("button", { name: "Enviar reporte" }));

// ADR-0060: the key tells the API that the next tap is the same report, so one fault is not logged twice.
describe.each([
  ["Perfil", fromProfile],
  ["a class", fromClass],
])("a fault report sent again from %s", (_from, open) => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const fill = async (post: () => Response) => {
    const opened = await open(post);
    await fireEvent.press(await opened.screen.findByRole("button", { name: "Reformer 3" }));
    await describeFault(opened.screen, "El resorte se soltó.");
    await send(opened.screen);
    await opened.screen.findByRole("alert");
    return opened;
  };

  it.each<[string, Answer]>([
    ["its answer was lost", "lost"],
    ["the server failed", 503],
  ])("carries the same key when %s", async (_case, first) => {
    const { fetcher, screen } = await fill(answers(first));
    await send(screen);
    expect(await screen.findByText("Gracias por avisar")).toBeOnTheScreen();

    const [one, two] = sentKeys(fetcher);
    expect(one).toEqual(expect.any(String));
    expect(two).toBe(one);
  });

  it("carries another key once it was edited", async () => {
    const { fetcher, screen } = await fill(answers("lost"));
    await describeFault(screen, "El resorte rojo se soltó.");
    await send(screen);
    expect(await screen.findByText("Gracias por avisar")).toBeOnTheScreen();

    const [one, two] = sentKeys(fetcher);
    expect(two).toEqual(expect.any(String));
    expect(two).not.toBe(one);
  });

  it("carries another key once the server answered it", async () => {
    const { fetcher, screen } = await fill(answers(400));
    await send(screen);
    expect(await screen.findByText("Gracias por avisar")).toBeOnTheScreen();

    const [one, two] = sentKeys(fetcher);
    expect(two).toEqual(expect.any(String));
    expect(two).not.toBe(one);
  });
});
