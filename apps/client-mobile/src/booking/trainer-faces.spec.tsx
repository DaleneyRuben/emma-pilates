import type { UpcomingBookingDto } from "@pilates/api-contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { boliviaCivilDate } from "@pilates/mobile-core";
import { cleanup, render } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { ClientFetcherContext } from "../client-fetcher";
import { routeFetcher, staffPhotoRoute } from "../test-support";
import { BookingRow } from "./booking-card";
import { SessionFacts } from "./session-facts";

const hour = 60 * 60 * 1_000;
const daniela = { imageAssetId: "asset-daniela" };

async function renderWithFetcher(ui: ReactElement) {
  const fetcher = routeFetcher(staffPhotoRoute("asset-daniela"));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const screen = await render(
    <QueryClientProvider client={client}>
      <ClientFetcherContext.Provider value={fetcher}>{ui}</ClientFetcherContext.Provider>
    </QueryClientProvider>,
  );
  return { fetcher, screen };
}

const detail = (trainerPhoto: { imageAssetId: string } | null) => ({
  availableSeats: 3,
  bookedCount: 9,
  branch: { name: "Achumani" },
  capacity: 12,
  classType: { name: "Mat Pilates" },
  endsAt: new Date(Date.now() + 5 * hour).toISOString(),
  startsAt: new Date(Date.now() + 4 * hour).toISOString(),
  trainerName: "Daniela Ortiz",
  trainerPhoto,
});

const booking = (
  trainerPhoto: { imageAssetId: string } | null,
  startsIn = 26 * hour,
): UpcomingBookingDto => ({
  kind: "booking",
  bookingId: "booking-1",
  sessionId: "session-1",
  branchId: "branch-achumani",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  trainerPhoto,
  branchName: "Achumani",
  startsAt: new Date(Date.now() + startsIn).toISOString(),
  endsAt: new Date(Date.now() + startsIn + hour).toISOString(),
  capacity: 8,
  bookedCount: 1,
  attendeeInitials: [],
});

const bookingRow = (item: UpcomingBookingDto) => (
  <BookingRow
    cancellationWindowMinutes={150}
    item={item}
    onLeave={jest.fn()}
    onOpen={jest.fn()}
    onReschedule={jest.fn()}
    today={boliviaCivilDate(new Date())}
  />
);

// FIX-041 (follow-up 242), redesign batch 3: where the Trainer shows a face.
describe("the Trainer's face", () => {
  afterEach(async () => {
    await cleanup();
  });

  // Redesign batch 3 (audit row 11): the class detail names her, with no face.
  it("names her on the class detail without her photo", async () => {
    const { fetcher, screen } = await renderWithFetcher(
      <SessionFacts
        paidPlan
        cancellationWindowMinutes={150}
        detail={detail(daniela)}
        full={false}
      />,
    );

    expect(screen.getByTestId("session-trainer-name")).toHaveTextContent("Daniela Ortiz");
    expect(screen.queryByLabelText("Foto de Daniela Ortiz")).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("shows no initials on the class detail when she has no photo", async () => {
    const { screen } = await renderWithFetcher(
      <SessionFacts paidPlan cancellationWindowMinutes={150} detail={detail(null)} full={false} />,
    );

    expect(screen.queryByText("DO")).toBeNull();
    expect(screen.getByText("Daniela Ortiz")).toBeOnTheScreen();
  });

  // The owner's pick C: a following booking's row names her without a face.
  it("names her on a following booking's row without her photo", async () => {
    const { fetcher, screen } = await renderWithFetcher(bookingRow(booking(daniela)));

    expect(screen.getByText(/^Daniela Ortiz · Achumani$/)).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto de Daniela Ortiz")).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("shows no initials on a following booking's row when she has no photo", async () => {
    const { screen } = await renderWithFetcher(bookingRow(booking(null)));

    expect(screen.queryByText("DO")).toBeNull();
    expect(screen.getByText(/^Daniela Ortiz · Achumani$/)).toBeOnTheScreen();
  });

  it("shows no face on a booking line that names no trainer", async () => {
    const { fetcher, screen } = await renderWithFetcher(bookingRow(booking(daniela, hour)));

    expect(screen.getByText(/ · faltan menos de 2 h 30$/)).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto de Daniela Ortiz")).toBeNull();
    expect(screen.queryByText("DO")).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
