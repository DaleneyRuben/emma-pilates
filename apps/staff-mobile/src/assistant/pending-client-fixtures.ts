import { fireEvent } from "@testing-library/react-native";

import { jsonResponse, type routeFetcher } from "../test-support";
import { assistantRoutes, invitation, newClient, openClientSearch } from "./assistant-fixtures";

type Routes = Parameters<typeof routeFetcher>[0];
const refused = (code: string, status: number) => jsonResponse({ code, status }, status);
const invitationPath = "/api/v1/assistant/client-invitations/client-new";

/** Clientas with Marta still pending, as the server keeps her: found until she is cancelled. */
export function pendingClientRoutes(extra: Routes = {}): Routes {
  const state = { cancelled: false, email: "marta@example.com" };
  const marta = () => ({ ...newClient, name: "Marta Nueva", email: state.email });
  return {
    ...assistantRoutes(),
    "/api/v1/assistant/clients?query=mar": () => jsonResponse(state.cancelled ? [] : [marta()]),
    "/api/v1/assistant/clients/client-new": () =>
      state.cancelled
        ? refused("client_not_found", 404)
        : jsonResponse({
            client: marta(),
            subscription: { status: "none", subscription: null },
            nextBooking: null,
            recentHistory: [],
            creditAvailableCentavos: 0,
          }),
    [invitationPath]: () =>
      state.cancelled
        ? refused("client_invitation_not_found", 404)
        : jsonResponse({ ...invitation, name: "Marta Nueva", email: state.email }),
    [`${invitationPath}/email-delivery`]: () => jsonResponse({ bounced: false }),
    [`POST ${invitationPath}/cancellation`]: () => {
      state.cancelled = true;
      return new Response(null, { status: 204 });
    },
    [`POST ${invitationPath}/email-corrections`]: (init) => {
      state.email = (JSON.parse(String(init?.body)) as { email: string }).email;
      return jsonResponse({ ...invitation, email: state.email });
    },
    ...extra,
  };
}

/** Finds Marta in Clientas and opens her file. */
export async function openPendingClient(routes: Routes) {
  const screen = await openClientSearch(routes);
  await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "mar");
  await fireEvent.press(await screen.findByTestId("client-result-client-new"));
  await screen.findByRole("button", { name: "Reenviar enlace" });
  return screen;
}
