import { act, cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { AppState, type AppStateStatus, Dimensions, Linking } from "react-native";

import App from "../../../App";
import { homeRoutes } from "../../administrator/salaries/salaries-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import {
  contactAlert,
  staffMember,
  unfinishedPurchase,
} from "../../test-support/usability-fixtures";

jest.setTimeout(20_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const appStateListeners = new Set<(state: AppStateStatus) => void>();
jest.spyOn(AppState, "addEventListener").mockImplementation((type, listener) => {
  const heard = listener as (state: AppStateStatus) => void;
  if (type === "change") appStateListeners.add(heard);
  return { remove: () => appStateListeners.delete(heard) } as unknown as ReturnType<
    typeof AppState.addEventListener
  >;
});
const comeBack = async () => {
  for (const state of ["background", "active"] as const) {
    await act(async () => appStateListeners.forEach((listener) => listener(state)));
  }
};

const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

const brenda = unfinishedPurchase({ expiresAt: inHours(5) });
const gilian = unfinishedPurchase({
  amountDueCentavos: 24_700,
  classAllowance: 4,
  clientId: "client-gilian",
  contactable: false,
  expiresAt: inHours(3),
  hasReceipt: false,
  name: "Gilian Torres",
  purchaseIntentId: "intent-gilian",
});
const jimena = unfinishedPurchase({
  amountDueCentavos: 50_200,
  classAllowance: 8,
  clientId: "client-jimena",
  expiresAt: inHours(-20),
  hasReceipt: false,
  name: "Jimena Soria",
  open: false,
  phone: null,
  purchaseIntentId: "intent-jimena",
});
const path = "/api/v1/administrator/unfinished-purchases";
const failed = () => jsonResponse({ code: "service_unavailable" }, 503);
const done = () => new Response(null, { status: 204 });
type Routes = Parameters<typeof routeFetcher>[0];

// A little server: marking and closing take her off the list, undoing brings her back.
function studio(purchases: UnfinishedPurchaseDto[], extra: Routes = {}): Routes {
  let items = purchases;
  const routes: Routes = {
    "/api/v1/administrator/contact-alerts": () =>
      jsonResponse({ items: [contactAlert()], totalItems: 1 }),
    [path]: () => jsonResponse({ items, totalItems: items.length }),
  };
  for (const purchase of purchases) {
    const leave = () => {
      items = items.filter((item) => item !== purchase);
      return done();
    };
    routes[`POST ${path}/${purchase.purchaseIntentId}/contacted`] = leave;
    routes[`DELETE ${path}/${purchase.purchaseIntentId}/contacted`] = () => {
      items = purchases;
      return done();
    };
    routes[`/api/v1/assistant/clients/${purchase.clientId}/open-purchase`] = () =>
      jsonResponse({ purchase });
    routes[`POST /api/v1/assistant/purchase-intents/${purchase.purchaseIntentId}/close`] = leave;
  }
  return { ...routes, ...extra };
}

async function openInicio(role: "administrator" | "coordinator", routes: Routes) {
  const fetcher = routeFetcher(
    homeRoutes({
      ...(role === "coordinator"
        ? { "/api/v1/staff-members/current": () => jsonResponse(staffMember(role, "Carolina")) }
        : {}),
      ...routes,
    }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  return { fetcher, screen };
}

async function openList(
  purchases: UnfinishedPurchaseDto[],
  extra: Routes = {},
  role: "administrator" | "coordinator" = "administrator",
) {
  const { fetcher, screen } = await openInicio(role, studio(purchases, extra));
  await fireEvent.press(
    role === "administrator"
      ? await screen.findByTestId("administrator-home-contacts")
      : await screen.findByRole("button", { name: "Ver todas" }),
  );
  await fireEvent.press(await screen.findByRole("tab", { name: /^Compras sin terminar/ }));
  return { fetcher, screen };
}

type Screen = Awaited<ReturnType<typeof openList>>["screen"];

const openSheet = async (screen: Screen, purchase: UnfinishedPurchaseDto) => {
  await fireEvent.press(
    await screen.findByTestId(`unfinished-purchase-${purchase.purchaseIntentId}`),
  );
  return within(await screen.findByTestId("unfinished-purchase-sheet"));
};

describe("«Compras sin terminar» in the staff app", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(Linking.openURL).mockClear();
    appStateListeners.clear();
  });

  it("opens from the Administrator's Inicio, which counts both lists", async () => {
    const { screen } = await openInicio("administrator", studio([brenda, gilian, jimena]));

    const entry = await screen.findByRole("button", { name: "Para contactar, 4" });
    await fireEvent.press(entry);

    expect(await screen.findByRole("tab", { name: "Seguimiento · 1" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Compras sin terminar · 3" })).toBeSelected();
    expect(screen.getByText("Subieron la foto y falta enviarla · 1")).toBeOnTheScreen();
    expect(screen.getByText("No subieron la foto · 2")).toBeOnTheScreen();
    expect(screen.getByText("Bs 697")).toBeOnTheScreen();
    expect(screen.getByText(/^Escribe una sola vez por compra\./)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("tab", { name: "Seguimiento · 1" }));
    expect(screen.getByText("Carla Mendoza")).toBeOnTheScreen();
    expect(screen.queryByText("Brenda Aliaga")).toBeNull();
  });

  it("is up to date in Inicio when nobody waits", async () => {
    const { screen } = await openInicio(
      "administrator",
      studio([], {
        "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
      }),
    );

    expect(await screen.findByRole("button", { name: "Para contactar, Al día" })).toBeOnTheScreen();
  });

  it("leads the Coordinator's Inicio, counts on her tab, and shows her the amounts", async () => {
    const { screen } = await openInicio("coordinator", studio([brenda, gilian]));

    expect(await screen.findByText("Para contactar · 3")).toBeOnTheScreen();
    // Brenda uploaded the photo; Gilian did not, and comes after the follow-up.
    expect(
      screen
        .getAllByTestId(/^(contact-row|unfinished-purchase)-/)
        .map((row) => row.props.testID as string),
    ).toEqual([
      "unfinished-purchase-intent-brenda",
      "contact-row-client-carla",
      "unfinished-purchase-intent-gilian",
    ]);
    expect(screen.getAllByText(/^Falta enviar su comprobante · /)).toHaveLength(2);
    const badge = screen.getByTestId("contact-list-count", { includeHiddenElements: true });
    expect(within(badge).getByText("3", { includeHiddenElements: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("unfinished-purchase-intent-brenda"));
    const sheet = within(await screen.findByTestId("unfinished-purchase-sheet"));
    expect(sheet.getByText("12 clases · Bs 697")).toBeOnTheScreen();
  });

  it("writes to her once, asks on the way back, and can undo the mark", async () => {
    const { fetcher, screen } = await openList([brenda, jimena]);
    const sheet = await openSheet(screen, brenda);
    expect(
      sheet.getByText(/^Subió la foto y falta enviarla\. Su compra se cierra/),
    ).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));

    expect(Linking.openURL).toHaveBeenCalledWith(
      `https://wa.me/59170000021?text=${encodeURIComponent(
        "Hola, Brenda. Falta enviar tu comprobante. Abre tu compra, elige la foto otra vez y toca “Enviar comprobante”. ¿Te ayudo?",
      )}`,
    );
    await comeBack();
    expect(await screen.findByText("¿Marcar a Brenda como contactada?")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Marcar" }));

    expect(await screen.findByText("Marcaste a Brenda como contactada")).toBeOnTheScreen();
    expect(await screen.findByRole("tab", { name: "Compras sin terminar · 1" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Deshacer" }));

    expect(await screen.findByRole("tab", { name: "Compras sin terminar · 2" })).toBeOnTheScreen();
    expect(fetcher).toHaveBeenCalledWith(
      `${path}/intent-brenda/contacted`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("calls her without a message", async () => {
    const { screen } = await openList([brenda]);
    const sheet = await openSheet(screen, brenda);
    await fireEvent.press(sheet.getByRole("button", { name: "Llamar a Brenda Aliaga" }));

    expect(Linking.openURL).toHaveBeenCalledWith("tel:+59170000021");
  });

  it("marks who has no phone from her sheet, and says when it fails", async () => {
    let down = true;
    const { screen } = await openList([jimena], {
      [`POST ${path}/intent-jimena/contacted`]: () => (down ? failed() : done()),
    });
    const sheet = await openSheet(screen, jimena);
    expect(sheet.getByText("Sin teléfono · Háblale en el estudio.")).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: /^WhatsApp a / })).toBeNull();
    expect(sheet.queryByRole("button", { name: "Cerrar compra" })).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: "Contactada" }));

    expect(await sheet.findByText("No pudimos marcarla. Inténtalo de nuevo.")).toBeOnTheScreen();
    down = false;
    await fireEvent.press(sheet.getByRole("button", { name: "Contactada" }));
    expect(await screen.findByText("Marcaste a Jimena como contactada")).toBeOnTheScreen();
  });

  it("leaves alone who still has time and uploaded nothing", async () => {
    const { screen } = await openList([gilian]);
    const sheet = await openSheet(screen, gilian);

    expect(sheet.getByText(/Escríbele después de esa hora\.$/)).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: /^WhatsApp a / })).toBeNull();
    expect(sheet.queryByRole("button", { name: "Contactada" })).toBeNull();
    expect(sheet.getByRole("button", { name: "Cerrar compra" })).toBeOnTheScreen();
  });

  it("asks before closing with what she did meanwhile, and says she can be charged", async () => {
    const { screen } = await openList([gilian], {
      "/api/v1/assistant/clients/client-gilian/open-purchase": () =>
        jsonResponse({ purchase: { ...gilian, hasReceipt: true, holdsFounderPlace: true } }),
    });
    const sheet = await openSheet(screen, gilian);
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar compra" }));

    const question = within(await screen.findByTestId("close-purchase-sheet"));
    expect(question.getByText("¿Cerrar la compra de Gilian Torres?")).toBeOnTheScreen();
    expect(
      question.getByText(
        "Podrás cobrarle en el estudio, o podrá elegir otro plan en su app. Su lugar de fundadora queda libre. Esto no se puede deshacer.",
      ),
    ).toBeOnTheScreen();
    expect(
      question.getByText(
        "Subió una foto: puede que ya haya pagado. Mira la cuenta del banco antes de cerrar.",
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(question.getByRole("button", { name: "Cerrar compra" }));

    expect(
      await screen.findByText("Cerraste la compra de Gilian Torres. Ya puedes cobrarle."),
    ).toBeOnTheScreen();
    expect(await screen.findByText("Ninguna compra quedó a medias")).toBeOnTheScreen();
  });

  it.each([
    ["administrator", "Revisa el pago en Pagos.", "Ver pagos"],
    ["coordinator", "Administración revisará el pago.", "Entendido"],
  ] as const)("sends the %s on when the receipt came first", async (role, line, action) => {
    const { screen } = await openList(
      [brenda],
      {
        "POST /api/v1/assistant/purchase-intents/intent-brenda/close": () =>
          jsonResponse({ code: "purchase_intent_not_open" }, 409),
      },
      role,
    );
    const sheet = await openSheet(screen, brenda);
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar compra" }));
    await fireEvent.press(
      within(await screen.findByTestId("close-purchase-sheet")).getByRole("button", {
        name: "Cerrar compra",
      }),
    );

    expect(await screen.findByText("Brenda ya envió su comprobante")).toBeOnTheScreen();
    expect(screen.getByText(`Esta compra ya no se puede cerrar. ${line}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: action }));
    expect(screen.queryByTestId("close-purchase-sheet")).toBeNull();
    if (role === "administrator") {
      expect(await screen.findByRole("header", { name: "Pagos" })).toBeOnTheScreen();
    }
  });

  it("says that nobody left one halfway, and offers to read it again", async () => {
    let down = true;
    const { screen } = await openList([], {
      [path]: () => (down ? failed() : jsonResponse({ items: [], totalItems: 0 })),
    });

    expect(
      await screen.findByText("No pudimos cargar las compras sin terminar."),
    ).toBeOnTheScreen();
    down = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Ninguna compra quedó a medias")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Aquí aparece quien empieza una compra en la app y no envía su comprobante.",
      ),
    ).toBeOnTheScreen();
  });

  it("keeps the list in a centred column on a tablet", async () => {
    const { height, width } = Dimensions.get("window");
    await act(async () =>
      Dimensions.set({ window: { fontScale: 1, height: 1180, scale: 2, width: 820 } }),
    );
    try {
      const { screen } = await openList([brenda]);
      expect(await screen.findByTestId("contact-list-column")).toHaveStyle({ maxWidth: 560 });
    } finally {
      await act(async () => Dimensions.set({ window: { fontScale: 1, height, scale: 2, width } }));
    }
  });
});
