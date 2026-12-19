import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: "+591 70011001",
  referralCode: "REF-LUCIA",
};

const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-11-11",
  },
};

const page = (items: unknown[]) => ({ items, hasMore: false, nextCursor: null });

const sources = (asset: string) =>
  [480, 960, 1440].map((width) => ({
    url: `/api/v1/promotion-images/${asset}/promotion_${width}/version-1`,
    mediaType: "image/webp",
    width,
    height: (width * 9) / 16,
  }));

const reformer = {
  id: "promotion-1",
  headline: "Nueva sala de Reformer en Urubó",
  description: "Desde el lunes 5 abrimos la segunda sala con seis camas nuevas.",
  image: { sources: sources("asset-1") },
};

const barre = {
  id: "promotion-2",
  headline: "Clases de Barre los sábados",
  description: "A las 9:00 en Centro, con Andrea.",
  image: { sources: sources("asset-2") },
};

function routes(overrides: Parameters<typeof routeFetcher>[0] = {}) {
  return {
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(active),
    "/api/v1/clients/current/referrals": () =>
      jsonResponse({ referralCode: "REF-LUCIA", referrals: [] }),
    "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page([])),
    "/api/v1/promotions": () => jsonResponse([reformer, barre]),
    ...overrides,
  };
}

async function openHome(fetcher: typeof globalThis.fetch) {
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => {
      expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  return screen;
}

describe("Client Home Promotions carousel", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Follow-up 319 (C02p): one compact card across the column at a time,
  // «Promoción · 1 de 2» on each, dots under the strip, the expand disc in the
  // corner, and a tap that opens the image; no «Ver más».
  it("shows one full-width card per published Promotion with its count and dots", async () => {
    const screen = await openHome(routeFetcher(routes()));

    await waitFor(() => {
      expect(screen.getByText("Nueva sala de Reformer en Urubó")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Novedades del estudio")).toBeNull();
    expect(screen.getByText("Nueva sala de Reformer en Urubó")).toHaveStyle({ fontSize: 20 });
    expect(screen.getByText("Promoción · 1 de 2")).toBeOnTheScreen();
    expect(screen.getByText("Promoción · 2 de 2")).toBeOnTheScreen();
    expect(screen.getByText("Clases de Barre los sábados")).toBeOnTheScreen();
    // Jest's window is 750 pt wide: the card spans the column, less two 16 pt margins.
    expect(screen.getAllByTestId("promotion-card")[0]).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 20,
      borderWidth: 1,
      width: 718,
    });
    expect(screen.getAllByTestId("promotion-expand")).toHaveLength(2);
    // The dots are hidden from screen readers: «1 de 2» already says it.
    const hidden = { includeHiddenElements: true };
    expect(screen.getAllByTestId("promotions-dot", hidden)).toHaveLength(1);
    expect(screen.getByTestId("promotions-dot-current", hidden)).toHaveStyle({ width: 16 });

    const [image] = screen.getAllByTestId("promotion-image");
    expect(image).toHaveStyle({ height: 72, width: 72 });
    expect(image?.props.source.uri).toMatch(
      /^https:\/\/api\.test\/api\/v1\/promotion-images\/asset-1\//,
    );
    expect(screen.queryByText(/Ver más/)).toBeNull();
    expect(
      screen.getByRole("button", { name: /^Promoción · 1 de 2: Nueva sala de Reformer/ }),
    ).toBeOnTheScreen();
  });

  it("shows a single Promotion without a count or dots", async () => {
    const screen = await openHome(
      routeFetcher(routes({ "/api/v1/promotions": () => jsonResponse([reformer]) })),
    );

    await waitFor(() => {
      expect(screen.getByText("Nueva sala de Reformer en Urubó")).toBeOnTheScreen();
    });
    expect(screen.getByText("Promoción")).toBeOnTheScreen();
    expect(screen.queryByText(/de 1/)).toBeNull();
    expect(screen.queryByTestId("promotions-dots", { includeHiddenElements: true })).toBeNull();
  });

  // Follow-up 319 (C02v): the tapped promotion's image over the whole screen,
  // its headline and description under it, «2 de 2» and «Cerrar».
  it("opens the tapped promotion full screen and closes it", async () => {
    const screen = await openHome(routeFetcher(routes()));
    await waitFor(() => {
      expect(screen.getByText("Clases de Barre los sábados")).toBeOnTheScreen();
    });
    expect(screen.queryByTestId("promotion-viewer-pages")).toBeNull();

    await fireEvent.press(
      screen.getByRole("button", { name: /^Promoción · 2 de 2: Clases de Barre/ }),
    );

    const viewer = within(screen.getByTestId("promotion-viewer-pages"));
    expect(viewer.getByText("Clases de Barre los sábados")).toBeOnTheScreen();
    expect(viewer.getByText("A las 9:00 en Centro, con Andrea.")).toBeOnTheScreen();
    expect(screen.getByText("2 de 2")).toBeOnTheScreen();
    const pictures = viewer.getAllByTestId("promotion-viewer-image");
    expect(pictures[0]?.props.source.uri).toMatch(/promotion_1440\//);

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => {
      expect(screen.queryByTestId("promotion-viewer-pages")).toBeNull();
    });
    expect(screen.getByText("Promoción · 2 de 2")).toBeOnTheScreen();
  });

  // Follow-up 320 (02Tv): on an iPad in landscape the image fits the height
  // under the top row, centred, the copy under it at the image's width. The
  // pages follow the body's measured size, which tracks a rotation.
  it("fits the viewer's image in a landscape iPad's height", async () => {
    const screen = await openHome(routeFetcher(routes()));
    await waitFor(() => {
      expect(screen.getByText("Clases de Barre los sábados")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Promoción · 1 de 2: Nueva sala/ }));

    await fireEvent(screen.getByTestId("promotion-viewer-body"), "layout", {
      nativeEvent: { layout: { height: 650, width: 1194, x: 0, y: 0 } },
    });
    expect(screen.getAllByTestId("promotion-viewer-page")[0]).toHaveStyle({ width: 1194 });
    const [frame] = screen.getAllByTestId("promotion-viewer-image-frame");
    expect(frame).toHaveStyle({ height: 540, width: 960 });
    expect(screen.getAllByTestId("promotion-viewer-copy")[0]).toHaveStyle({
      paddingHorizontal: 0,
      width: 960,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => {
      expect(screen.queryByTestId("promotion-viewer-pages")).toBeNull();
    });
  });

  it("holds a placeholder while the list loads and hides the section when it is empty", async () => {
    let answer: (() => void) | undefined;
    const pending = new Promise<Response>((resolve) => {
      answer = () => resolve(jsonResponse([]));
    });
    const fetcher = routeFetcher(routes());
    const promotionsFetcher = jest.fn((input: RequestInfo | URL, init?: RequestInit) =>
      input.toString() === "/api/v1/promotions" ? pending : fetcher(input, init),
    ) as unknown as typeof globalThis.fetch;
    const screen = await openHome(promotionsFetcher);

    expect(screen.getByLabelText("Cargando promociones")).toBeOnTheScreen();
    // C02p2: the loading card spans the column; three bones 9 apart.
    expect(screen.getByLabelText("Cargando promociones")).toHaveStyle({
      alignSelf: "stretch",
      width: undefined,
    });
    const copy = screen.getByTestId("promotions-loading-copy");
    expect(copy).toHaveStyle({ gap: 9 });
    expect(copy.children).toHaveLength(3);
    answer?.();

    await waitFor(() => {
      expect(screen.queryByLabelText("Cargando promociones")).not.toBeOnTheScreen();
    });
    expect(screen.queryByTestId("promotions-carousel")).not.toBeOnTheScreen();
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
  });

  it("hides the section when the list fails and keeps the rest of Home", async () => {
    const screen = await openHome(
      routeFetcher(
        routes({
          "/api/v1/promotions": () => jsonResponse({ code: "unexpected_error", status: 500 }, 500),
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.queryByLabelText("Cargando promociones")).not.toBeOnTheScreen();
    });
    expect(screen.queryByTestId("promotions-carousel")).not.toBeOnTheScreen();
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
  });

  it("drops a card whose image no longer exists and reads the list again", async () => {
    let reads = 0;
    const screen = await openHome(
      routeFetcher(
        routes({
          "/api/v1/promotions": () => {
            reads += 1;
            return jsonResponse(reads === 1 ? [reformer, barre] : [barre]);
          },
        }),
      ),
    );
    await waitFor(() => {
      expect(screen.getByText("Nueva sala de Reformer en Urubó")).toBeOnTheScreen();
    });

    const [reformerImage] = screen.getAllByTestId("promotion-image");
    await fireEvent(reformerImage!, "error");

    await waitFor(() => {
      expect(screen.queryByText("Nueva sala de Reformer en Urubó")).not.toBeOnTheScreen();
    });
    expect(screen.getByText("Clases de Barre los sábados")).toBeOnTheScreen();
    expect(screen.getByText("Promoción")).toBeOnTheScreen();
    await waitFor(() => {
      expect(reads).toBe(2);
    });
  });

  it("reads the list again on pull to refresh and hides the section once nothing is published", async () => {
    let reads = 0;
    const screen = await openHome(
      routeFetcher(
        routes({
          "/api/v1/promotions": () => {
            reads += 1;
            return jsonResponse(reads === 1 ? [reformer] : []);
          },
        }),
      ),
    );
    await waitFor(() => {
      expect(screen.getByText("Nueva sala de Reformer en Urubó")).toBeOnTheScreen();
    });

    // React Native's Jest mock keeps no props on the refresh control host, so
    // it is the scroll view's first child; the event still reaches onRefresh.
    const [refreshControl] = screen.getByTestId("home-scroll").children;
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    await waitFor(() => {
      expect(screen.queryByTestId("promotions-carousel")).not.toBeOnTheScreen();
    });
    expect(reads).toBe(2);
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
  });
});
