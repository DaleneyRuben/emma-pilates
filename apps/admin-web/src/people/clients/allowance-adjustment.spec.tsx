import { getListAdminClientsQueryKey } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const adjustments: { classes: number; reason: string }[] = [];

describe("AW22 courtesy and class return", () => {
  useMockServer();
  beforeEach(() => {
    adjustments.length = 0;
    server.use(
      ...signedInHandlers(),
      acquisitionHandler(),
      http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse(luciaDetail),
      ),
      http.post(
        apiUrl(`${clientsPath}/:clientId/allowance-adjustments`),
        async ({ request }) => {
          adjustments.push(
            (await request.json()) as { classes: number; reason: string },
          );
          return jsonResponse(
            {
              id: "aa000000-0000-5000-8000-000000000001",
              classes: adjustments[0]?.classes,
              reason: adjustments[0]?.reason,
            },
            201,
          );
        },
      ),
    );
  });

  // 2026-11-27: courtesy classes are no longer granted (owner decision).
  it("offers no courtesy class", async () => {
    const { user } = renderAdmin("/clientas");
    await user.click(
      await screen.findByRole("button", { name: "Lucía Fernández" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    await within(panel).findByRole("button", { name: "Devolver una clase" });
    expect(
      within(panel).queryByRole("button", { name: /cortesía/ }),
    ).not.toBeInTheDocument();
  });

  it("records a returned class", async () => {
    const { user } = renderAdmin("/clientas");
    await user.click(
      await screen.findByRole("button", { name: "Lucía Fernández" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    await user.click(
      await within(panel).findByRole("button", { name: "Devolver una clase" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: /clase devuelta/,
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Registrar devolución" }),
    );

    await waitFor(() =>
      expect(adjustments).toEqual([{ classes: 1, reason: "class_return" }]),
    );
  });

  const openReturn = async () => {
    const { user } = renderAdmin("/clientas");
    await user.click(
      await screen.findByRole("button", { name: "Lucía Fernández" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    const send = async () => {
      if (screen.queryByRole("alertdialog") === null) {
        await user.click(
          await within(panel).findByRole("button", {
            name: "Devolver una clase",
          }),
        );
      }
      await user.click(
        within(await screen.findByRole("alertdialog")).getByRole("button", {
          name: "Registrar devolución",
        }),
      );
    };
    return { send };
  };
  const answerReturns = (loseFirst: boolean) => {
    const keys: (string | null)[] = [];
    server.use(
      http.post(
        apiUrl(`${clientsPath}/:clientId/allowance-adjustments`),
        ({ request }) => {
          keys.push(request.headers.get("idempotency-key"));
          return loseFirst && keys.length === 1
            ? HttpResponse.error()
            : jsonResponse(
                {
                  id: "aa000000-0000-5000-8000-000000000001",
                  classes: 1,
                  reason: "class_return",
                },
                201,
              );
        },
      ),
    );
    return keys;
  };

  // ADR-0060: the saved return whose answer was lost is not counted again.
  it("sends the same key again when the answer is lost", async () => {
    const keys = answerReturns(true);
    const { send } = await openReturn();
    await send();
    await screen.findByText(
      "No pudimos registrar la clase. Inténtalo de nuevo.",
    );
    await send();

    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toEqual(expect.any(String));
    expect(keys[1]).toBe(keys[0]);
  });

  it("sends a new key for another return", async () => {
    const keys = answerReturns(false);
    const { send } = await openReturn();
    await send();
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    await send();

    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toEqual(expect.any(String));
    expect(keys[1]).not.toBe(keys[0]);
  });

  // Her row beside the file says «le quedan N de M» too.
  it("reads the list again after a returned class", async () => {
    const { user, queryClient } = renderAdmin("/clientas");
    await user.click(
      await screen.findByRole("button", { name: "Lucía Fernández" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    const refreshed = jest.spyOn(queryClient, "invalidateQueries");
    await user.click(
      await within(panel).findByRole("button", { name: "Devolver una clase" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: /clase devuelta/,
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Registrar devolución" }),
    );

    await waitFor(() =>
      expect(refreshed).toHaveBeenCalledWith({
        queryKey: getListAdminClientsQueryKey(),
      }),
    );
  });
});
