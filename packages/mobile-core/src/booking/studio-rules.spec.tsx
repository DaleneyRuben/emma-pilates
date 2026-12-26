import { render, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Text } from "../ui/text";

import { addCivilDays } from "../plans/start-date-options";
import { boliviaCivilDate } from "../time/session-format";
import {
  bookingClosure,
  bookingStrip,
  bookingWindowDays,
  formatCancellationWindow,
  noOpeningDate,
  useStudioRules,
} from "./studio-rules";

const rules = {
  cancellationWindowMinutes: 150,
  evaluationPriceCentavos: 7_000,
  plansFromPriceCentavos: 8_000,
  startDateLimitDays: 14,
  openingDate: null,
  bookingWindowDays: 7,
};

function Probe({ fetcher }: { fetcher: typeof globalThis.fetch }) {
  const studioRules = useStudioRules(fetcher);
  return (
    <Text variant="cuerpo">
      {studioRules === undefined
        ? "loading"
        : `${studioRules.cancellationWindowMinutes} ${studioRules.plansFromPriceCentavos}`}
    </Text>
  );
}

const renderProbe = (fetcher: typeof globalThis.fetch) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Probe fetcher={fetcher} />
    </QueryClientProvider>,
  );

describe("formatCancellationWindow", () => {
  it.each([
    [150, "2 h 30"],
    [180, "3 h"],
    [65, "1 h 05"],
    [45, "45 min"],
    [720, "12 h"],
  ])("writes %i minutes as «%s»", (minutes, label) => {
    expect(formatCancellationWindow(minutes)).toBe(label);
  });
});

// Booking ADR-0022.
describe("bookingClosure", () => {
  const today = boliviaCivilDate(new Date());
  const until = (openingDate: string | null, bookingOpen?: boolean) =>
    bookingClosure({ ...rules, openingDate, bookingOpen } as never);

  it("is the opening day while the server says booking is closed", () => {
    expect(until(addCivilDays(today, 1), false)).toEqual({
      until: addCivilDays(today, 1),
    });
    expect(until(addCivilDays(today, 1), true)).toBeNull();
    expect(until(addCivilDays(today, 1))).toBeNull();
    expect(bookingClosure(undefined)).toBeNull();
  });

  // Owner, 2026-12-26: no date means not open yet, once the server says so.
  it("has no day to give while the studio has none", () => {
    expect(until(null, false)).toEqual({ until: null });
    expect(until(null, true)).toBeNull();
    expect(until(null)).toBeNull();
    const soon = (openingDate: string | null, bookingOpen?: boolean) =>
      noOpeningDate({ ...rules, openingDate, bookingOpen } as never);
    expect(soon(null, false)).toBe(true);
    expect(soon(null, true)).toBe(false);
    expect(soon(addCivilDays(today, 1), false)).toBe(false);
    expect(noOpeningDate(undefined)).toBe(false);
  });

  it("opens by itself on the day, though the rules were read before it", () => {
    expect(until(today, false)).toBeNull();
  });
});

describe("useStudioRules", () => {
  it("reads the public studio rules through the app's fetcher", async () => {
    const fetcher = jest.fn().mockResolvedValue(new Response(JSON.stringify(rules)));
    const screen = await renderProbe(fetcher);

    await waitFor(() => expect(screen.getByText("150 8000")).toBeOnTheScreen());
    expect(fetcher).toHaveBeenCalledWith("/api/v1/studio-rules", expect.anything());
  });

  it("stays unknown when the rules cannot be read", async () => {
    const fetcher = jest.fn().mockResolvedValue(new Response("", { status: 503 }));
    const screen = await renderProbe(fetcher);

    await waitFor(() => expect(fetcher).toHaveBeenCalled());
    expect(screen.getByText("loading")).toBeOnTheScreen();
  });
});

describe("bookingWindowDays", () => {
  it("follows the booking window, counting today", () => {
    expect(bookingWindowDays({ ...rules, bookingWindowDays: 3 })).toBe(3);
    expect(bookingWindowDays({ ...rules, bookingWindowDays: 30 })).toBe(30);
  });

  it("assumes the default seven days until the rules are read", () => {
    expect(bookingWindowDays(undefined)).toBe(7);
  });
});

// FIX-031 (follow-up 234): seven chips share the strip's width, so a wider
// window keeps today and five days on it and leaves the rest to «Otra».
describe("bookingStrip", () => {
  const days = (count: number) =>
    Array.from({ length: count }, (_, index) => `2026-11-${String(index + 4).padStart(2, "0")}`);

  it("puts a window of seven days or fewer on the strip", () => {
    expect(bookingStrip(days(7))).toEqual({ strip: days(7), later: [] });
    expect(bookingStrip(days(3))).toEqual({ strip: days(3), later: [] });
  });

  it("leaves the days after the sixth to «Otra» in a wider window", () => {
    expect(bookingStrip(days(14))).toEqual({
      strip: days(6),
      later: days(14).slice(6),
    });
  });
});
