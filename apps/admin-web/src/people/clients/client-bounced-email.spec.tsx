import {
  type AdminClientDetailDto,
  type ClientEmailDeliveryDto,
  getGetAdminClientQueryKey,
} from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";

const invitationPath = "/api/v1/assistant/client-invitations/:clientId";
const reads: string[] = [];
const opened: { queryClient?: ReturnType<typeof renderAdmin>["queryClient"] } =
  {};

const delivery = (
  extra: Partial<ClientEmailDeliveryDto> = {},
): ClientEmailDeliveryDto => ({
  clientId: lucia.id,
  email: "lucia@ejemplo.con",
  bounced: true,
  // 22:30 of Friday in La Paz, already Saturday in UTC.
  bouncedAt: "2026-11-21T02:30:00.000Z",
  ...extra,
});

const openLucia = async ({
  coordinator = false,
  accountStatus = "active",
  answer = () => jsonResponse(delivery()),
  detail = {},
}: {
  coordinator?: boolean;
  accountStatus?: AdminClientDetailDto["accountStatus"];
  answer?: () => Response;
  detail?: Partial<AdminClientDetailDto>;
} = {}) => {
  server.use(...(coordinator ? coordinatorHandlers() : signedInHandlers()));
  server.use(
    acquisitionHandler(),
    http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
    http.get(apiUrl(`${clientsPath}/:clientId`), () =>
      jsonResponse({ ...luciaDetail, accountStatus, ...detail }),
    ),
    http.get(apiUrl(invitationPath), () =>
      problemResponse(404, "client_invitation_not_found"),
    ),
    http.get(apiUrl(`${invitationPath}/email-delivery`), ({ params }) => {
      reads.push(String(params.clientId));
      return answer();
    }),
  );
  const { queryClient, user } = renderAdmin("/clientas");
  opened.queryClient = queryClient;
  await user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  const panel = await screen.findByRole("region", { name: "Lucía Fernández" });
  await within(panel).findByText("Contacto");
  return panel;
};

const words =
  "El vie 20 nov rebotó un correo a lucia@ejemplo.con. Pídele que ponga otro en su app: Perfil, «Editar».";

// V09-6: she already has an account, so only she can change her address.
describe("a Client with an account whose email bounced", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
  });

  it.each([
    ["the Administrator", false],
    ["the Coordinator", true],
  ])(
    "tells %s over the tabs, with nothing to press",
    async (_who, coordinator) => {
      const panel = await openLucia({ coordinator });

      const text = await within(panel).findByText(words);
      const card = text.closest("section") as HTMLElement;
      expect(within(card).getByText("El correo rebotó")).toHaveClass(
        "text-peligro",
      );
      expect(within(card).queryByRole("button")).toBeNull();
      expect(
        card.compareDocumentPosition(within(panel).getByRole("tablist")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    },
  );

  it("says nothing while her email arrives", async () => {
    const panel = await openLucia({
      answer: () => jsonResponse(delivery({ bounced: false, bouncedAt: null })),
    });

    await waitFor(() => expect(reads).toHaveLength(1));
    expect(within(panel).queryByText("El correo rebotó")).toBeNull();
  });

  it("goes away once the file brings the address she confirmed", async () => {
    let bounced = true;
    const detail = { email: "lucia@ejemplo.con" };
    const panel = await openLucia({
      detail,
      answer: () =>
        jsonResponse(
          bounced
            ? delivery()
            : delivery({
                email: "lucia@ejemplo.com",
                bounced: false,
                bouncedAt: null,
              }),
        ),
    });
    await within(panel).findByText(words);

    bounced = false;
    detail.email = "lucia@ejemplo.com";
    await opened.queryClient?.refetchQueries({
      queryKey: getGetAdminClientQueryKey(lucia.id),
    });

    expect(await within(panel).findByText("lucia@ejemplo.com")).toBeVisible();
    await waitFor(() =>
      expect(within(panel).queryByText("El correo rebotó")).toBeNull(),
    );
    expect(reads).toHaveLength(2);
  });

  it("keeps the file whole and silent when it cannot be read", async () => {
    const panel = await openLucia({
      answer: () => problemResponse(403, "client_access_denied"),
    });

    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(within(panel).queryByText("El correo rebotó")).toBeNull();
    expect(within(panel).queryByRole("alert")).toBeNull();
    expect(within(panel).getByText("Contacto")).toBeVisible();
  });

  it("leaves a pending Client to her own card, never both", async () => {
    const panel = await openLucia({ accountStatus: "pending" });

    expect(
      await within(panel).findByText(/No pudimos entregar el correo/),
    ).toBeVisible();
    expect(within(panel).getAllByText("El correo rebotó")).toHaveLength(1);
    expect(within(panel).queryByText(words)).toBeNull();
  });

  it("does not ask for a closed account", async () => {
    const panel = await openLucia({ accountStatus: "disabled" });

    expect(await within(panel).findByText("Cuenta desactivada.")).toBeVisible();
    expect(reads).toEqual([]);
  });
});
