import {
  changeHealthPause,
  endHealthPause,
  getListClientHealthPausesQueryKey,
  grantHealthPause,
  listClientHealthPauses,
  previewHealthPause,
  previewHealthPauseChange,
  type ClientHealthPausesDto,
  type HealthPauseDto,
  type HealthPausePreviewDto,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../../api/fetcher";
import { idempotencyHeaders } from "../../../api/idempotency-key";

export type PauseDates = { startsOn: string; endsOn: string };

// Her health pauses, read again on every opening. Only the Administrator
// and the Coordinator may, the two Roles of this web (347).
export const healthPausesQueryOptions = (clientId: string) =>
  queryOptions({
    queryKey: getListClientHealthPausesQueryKey(clientId),
    queryFn: async ({ signal }) =>
      (await listClientHealthPauses(clientId, { signal }, adminFetch))
        .data as ClientHealthPausesDto,
    staleTime: 0,
  });

/** What ending or removing it would do; never a remembered answer. */
export const endPreviewQueryOptions = (pause: HealthPauseDto) =>
  queryOptions({
    queryKey: ["health-pause-end", pause.id, pause.version],
    queryFn: async ({ signal }) =>
      (
        await previewHealthPauseChange(
          pause.id,
          { end: true },
          { signal },
          adminFetch,
        )
      ).data as HealthPausePreviewDto,
    staleTime: 0,
    gcTime: 0,
  });

export const readPausePreview = async (
  clientId: string,
  pause: HealthPauseDto | undefined,
  dates: PauseDates,
): Promise<HealthPausePreviewDto> =>
  (pause === undefined
    ? await previewHealthPause(clientId, dates, undefined, adminFetch)
    : await previewHealthPauseChange(pause.id, dates, undefined, adminFetch)
  ).data as HealthPausePreviewDto;

export const sendGrant = (
  clientId: string,
  body: PauseDates & { note?: string },
  key: string,
) => grantHealthPause(clientId, body, idempotencyHeaders(key), adminFetch);

export const sendChange = (
  pause: HealthPauseDto,
  body: PauseDates & { note: string | null },
) =>
  changeHealthPause(
    pause.id,
    { ...body, version: pause.version },
    undefined,
    adminFetch,
  );

export const sendEnd = (pause: HealthPauseDto) =>
  endHealthPause(pause.id, { version: pause.version }, undefined, adminFetch);
