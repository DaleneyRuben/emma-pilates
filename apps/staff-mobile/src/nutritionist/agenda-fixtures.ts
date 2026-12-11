import { boliviaCivilDate } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import { entry, page, routes } from "./nutritionist-test-support";

// Round 2 + round 4 agenda fixtures (BG-5): the agenda (today on) and the
// «Sin marcar» walk (a `from` in the past) answer from the same route.
type Attendance = "attended" | "no_show" | null;
type Entry = ReturnType<typeof entry> & { attendance?: Attendance };
type Route = (init?: RequestInit) => Response;

export const marked = (base: ReturnType<typeof entry>, attendance: Attendance): Entry => ({
  ...base,
  attendance,
});

/** A slot that started `minutesAgo` minutes ago, in Bolivia time. */
export const startedAgo = (minutesAgo = 15) => {
  const started = new Date(Date.now() - minutesAgo * 60_000);
  const time = new Intl.DateTimeFormat("es-BO", {
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    timeZone: "America/La_Paz",
  }).format(started);
  return { date: boliviaCivilDate(started), time };
};

export function agendaFetcher({
  agenda,
  extra = {},
  unmarked,
}: {
  agenda: () => Entry[];
  extra?: Record<string, Route>;
  unmarked: () => Entry[];
}) {
  const others = routeFetcher(routes(extra));
  return jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = typeof input === "string" ? input : input.toString();
    const method = init?.method?.toUpperCase() ?? "GET";
    if (method === "GET" && path.split("?")[0] === "/api/v1/nutritionist/evaluations") {
      const items = path.includes("from=") ? unmarked() : agenda();
      return Promise.resolve(jsonResponse(page(items)));
    }
    return others(input, init);
  }) as unknown as jest.Mock & typeof globalThis.fetch;
}

export const noContent = () => new Response(null, { status: 204 });
