import type {
  AdminClientDetailDto,
  AdminClientDto,
  HealthPauseDto,
} from "@pilates/api-contracts";

export type PauseSpan = { startsOn: string; endsOn: string };

/**
 * Whether a pause of any kind runs today: before its first day and after its
 * last she is still «Activa» (owner, 2026-12-22). The API says it.
 */
export const isPaused = (
  client: Pick<AdminClientDto | AdminClientDetailDto, "planPause">,
): boolean => client.planPause?.running === true;

// A pause two Plans share is joined in `planPause` from the half that is not
// over, so its first day may be that of any half (354).
const isOf = (pause: HealthPauseDto, span: PauseSpan): boolean => {
  const halves = pause.wholePause?.halves ?? [];
  return (
    [pause, ...halves].some(({ startsOn }) => startsOn === span.startsOn) &&
    [pause, ...halves].some(({ endsOn }) => endsOn === span.endsOn)
  );
};

/**
 * Her 15-day pause, for the line under the Plan. Neither the Plan's pause nor
 * its Freeze says which kind it is; a health pause has a block of its own.
 */
export function ordinaryPause(
  client: AdminClientDetailDto,
  healthPauses: readonly HealthPauseDto[],
): PauseSpan | null {
  const { freeze } = client.subscription;
  const spans = [
    ...(freeze?.state === "approved" ? [freeze] : []),
    ...(client.planPause == null ? [] : [client.planPause]),
  ];
  return (
    spans.find((span) => !healthPauses.some((pause) => isOf(pause, span))) ??
    null
  );
}
