import { useListSessionAvailability } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  civilDateRange,
  hasStarted,
  illustrations,
  OutlinedButton,
  StateScreen,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";

import { useClientFetcher } from "../client-fetcher";
import { allClassTypes, type BrowseState } from "./use-browse-sessions";
import { scheduleComingSoon, seeWhatsComing, useNoVisiblePlan } from "../presale/coming-soon";

const weekdayFormatter = new Intl.DateTimeFormat("es-BO", { timeZone: "UTC", weekday: "long" });

/** «jueves 5» for a civil date. */
export function dayName(civilDate: string): string {
  const date = new Date(`${civilDate}T12:00:00.000Z`);
  return `${weekdayFormatter.format(date)} ${date.getUTCDate()}`;
}

/**
 * The next day of the strip with a Session of the chosen Class Type (walkthrough
 * n.º 6, extra): one week query, made only while the filtered day is empty.
 */
function useNextDayWithClassType({
  branchId,
  classTypeId,
  dates,
  enabled,
  selectedDate,
}: {
  branchId: string | undefined;
  classTypeId: string;
  dates: readonly string[];
  enabled: boolean;
  selectedDate: string;
}): string | undefined {
  const fetcher = useClientFetcher();
  const week = useListSessionAvailability(
    {
      branchId: branchId ?? "",
      from: civilDateRange(dates[0]).from,
      until: civilDateRange(dates[dates.length - 1]).until,
      limit: 100,
    },
    { fetcher, query: { enabled: enabled && branchId !== undefined } },
  );
  if (!enabled || week.data?.status !== 200) return undefined;
  const now = new Date();
  const days = new Set(
    week.data.data
      .filter(
        (session) => session.classTypeId === classTypeId && !hasStarted(session.startsAt, now),
      )
      .map((session) => boliviaCivilDate(new Date(session.startsAt))),
  );
  const later = dates.filter((date) => date > selectedDate && days.has(date));
  return later[0] ?? dates.find((date) => date !== selectedDate && days.has(date));
}

/**
 * Follow-up 338 (C03s, 03Ts): no Plan is visible yet and nothing is on the
 * schedule, so there are no Class Types to filter and no class to choose.
 */
export function useScheduleComingSoon(state: BrowseState): boolean {
  const noPlan = useNoVisiblePlan() === true;
  return (
    noPlan &&
    !state.loading &&
    !state.failed &&
    state.pause === null &&
    state.classTypeId === allClassTypes &&
    state.visibleSessions.length === 0
  );
}

/**
 * 03's two empty states, each with its action (walkthrough n.º 6, option A).
 * Round 2 (C03b, C03c, C03l–C03o, 03Tc): the title is the one sentence.
 */
export function BrowseEmptyState({
  beside = false,
  branchId,
  classTypeName,
  classTypeId,
  dates,
  onSelectDate,
  onShowAll,
  selectedDate,
  today,
}: {
  /** On a tablet, beside the class panel. */
  beside?: boolean;
  branchId: string | undefined;
  /** The chosen Class Type, or undefined for «Todas». */
  classTypeName: string | undefined;
  classTypeId: string;
  dates: readonly string[];
  onSelectDate: (date: string) => void;
  onShowAll: () => void;
  selectedDate: string;
  today: string;
}) {
  const filtered = classTypeName !== undefined;
  const comingSoon = useNoVisiblePlan() === true;
  const navigation = useNavigation<{ navigate: (screen: "Plans") => void }>();
  const nextWithType = useNextDayWithClassType({
    branchId,
    classTypeId,
    dates,
    enabled: filtered,
    selectedDate,
  });

  if (filtered) {
    const day = selectedDate === today ? "Hoy" : `El ${dayName(selectedDate).split(" ")[0]}`;
    return (
      <StateScreen
        // Boards C03b, C03c, 03Tc (audit row 20): the side drawing, not a disc.
        illustration={illustrations.emptyGeneral}
        primaryAction={{ label: "Ver todas las clases", onPress: onShowAll }}
        testID="browse-empty"
        textAction={
          nextWithType === undefined
            ? undefined
            : {
                label: `Ver el ${dayName(nextWithType)}`,
                onPress: () => onSelectDate(nextWithType),
              }
        }
        title={`${day} no hay ${classTypeName}`}
      />
    );
  }

  // Follow-up 338b (C03s, 03Ts): before any Plan is visible there is no
  // schedule to look through; the coming-soon page says what is on the way.
  if (comingSoon) {
    const seePlans = () => navigation.navigate("Plans");
    // 03Ts: the panel beside the days says it; here only the way on.
    if (beside) return <OutlinedButton label={seeWhatsComing} onPress={seePlans} />;
    return (
      <StateScreen
        illustration={illustrations.emptyGeneral}
        testID="browse-empty"
        outlinedAction={{ label: seeWhatsComing, onPress: seePlans }}
        title={scheduleComingSoon}
      />
    );
  }

  const next = dates[dates.indexOf(selectedDate) + 1];
  return (
    <StateScreen
      illustration={illustrations.emptyGeneral}
      primaryAction={
        next === undefined
          ? undefined
          : {
              label: selectedDate === today ? "Ver mañana" : `Ver el ${dayName(next)}`,
              onPress: () => onSelectDate(next),
            }
      }
      testID="browse-empty"
      title="Este día no hay clases"
    />
  );
}
