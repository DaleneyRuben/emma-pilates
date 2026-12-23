import { screen, within } from "@testing-library/react";
import { http } from "msw";
import type {
  AdminClientDetailDto,
  ClientHealthPausesDto,
} from "@pilates/api-contracts";
import { grantPreview, noHealthPauses } from "../test/health-pause-fixtures";
import { apiUrl, jsonResponse, server } from "../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../test/people-fixtures";
import { renderAdmin } from "../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";

export const pausesPath = `${clientsPath}/:clientId/health-pauses`;
export const pausePath = "/api/v1/administrator/health-pauses/:pauseId";

export const openFile = async ({
  health = noHealthPauses,
  detail = luciaDetail,
  coordinator = false,
}: {
  health?: ClientHealthPausesDto | (() => Response);
  detail?: AdminClientDetailDto;
  coordinator?: boolean;
} = {}) => {
  server.use(
    http.get(apiUrl(clientsPath), () =>
      jsonResponse(clientPage([{ ...lucia, planPause: detail.planPause }])),
    ),
    http.get(apiUrl(`${clientsPath}/:clientId`), () => jsonResponse(detail)),
    http.get(apiUrl(pausesPath), () =>
      typeof health === "function" ? health() : jsonResponse(health),
    ),
    acquisitionHandler(),
    ...(coordinator ? coordinatorHandlers() : signedInHandlers()),
  );
  const { user } = renderAdmin("/clientas");
  await user.click(await screen.findByRole("button", { name: lucia.name }));
  const panel = await screen.findByRole("region", { name: lucia.name });
  await within(panel).findByText("Acciones");
  return { user, panel };
};

export const openPause = async (options?: Parameters<typeof openFile>[0]) => {
  const { user, panel } = await openFile(options);
  await user.click(
    await within(panel).findByRole("button", { name: "Pausa por salud" }),
  );
  const dialog = await screen.findByRole("alertdialog", {
    name: "Pausa por salud",
  });
  return { user, panel, dialog };
};

export const answerPreview = (body = grantPreview) =>
  server.use(
    http.post(apiUrl(`${pausesPath}/preview`), () => jsonResponse(body)),
  );

type User = Awaited<ReturnType<typeof openFile>>["user"];

export const reachReview = async (user: User) => {
  await user.type(
    await screen.findByLabelText("Primer día en pausa"),
    "25/11/2026",
  );
  await user.type(screen.getByLabelText("Último día en pausa"), "31/12/2099");
  await user.type(screen.getByLabelText("Nota (opcional)"), "Reposo");
  await user.click(screen.getByRole("button", { name: "Continuar" }));
  return screen.findByRole("alertdialog", { name: "Revisa la pausa" });
};
