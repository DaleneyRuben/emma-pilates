import type {
  ClientHealthPausesDto,
  HealthPauseDto,
} from "@pilates/api-contracts";
import { parseCivilDate } from "../../../components/form/civil-date";
import { firstDayProblem, lastDayLimit } from "./health-pause-copy";

/** What is being written: `YYYY-MM-DD` once a date is whole. */
export type PauseDraft = { startsOn: string; endsOn: string; note: string };

export const draftOf = (pause: HealthPauseDto | undefined): PauseDraft => ({
  startsOn: pause?.startsOn ?? "",
  endsOn: pause?.endsOn ?? "",
  note: pause?.note ?? "",
});

export type PauseDraftCheck = {
  /** The day once it is a real date, whatever the rules say of it. */
  startsOn: string | null;
  endsOn: string | null;
  startsOnProblem: string | null;
  endsOnProblem: string | null;
  ready: boolean;
};

/** A date typed to its end that no calendar has. */
const impossible = (text: string) =>
  text.length === 10 ? "Elige una fecha válida." : null;

export function checkDraft(
  draft: PauseDraft,
  rules: ClientHealthPausesDto,
  pause: HealthPauseDto | undefined,
  today: string,
): PauseDraftCheck {
  const startsOn = parseCivilDate(draft.startsOn);
  const endsOn = parseCivilDate(draft.endsOn);
  const startsOnProblem =
    startsOn === null
      ? impossible(draft.startsOn)
      : firstDayProblem(startsOn, rules, pause?.startsOn);
  const limit = lastDayLimit(startsOn, today);
  const endsOnProblem =
    endsOn === null
      ? impossible(draft.endsOn)
      : endsOn < limit.min
        ? limit.minReason
        : null;
  return {
    startsOn,
    endsOn,
    startsOnProblem,
    endsOnProblem,
    ready:
      startsOn !== null &&
      endsOn !== null &&
      startsOnProblem === null &&
      endsOnProblem === null,
  };
}
