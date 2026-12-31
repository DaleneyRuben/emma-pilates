import {
  bookingStrip,
  bookingWindowDays,
  upcomingCivilDates,
  useBoliviaDay,
  useChosenDay,
  useStudioRules,
} from "@pilates/mobile-core";
import { useState } from "react";

import { useStaffFetcher } from "../staff-fetcher";

export type ScheduleView = "classes" | "evaluations";

// Horario always shows a week, even when the studio opens fewer days to book.
const weekDays = 7;
// ADR-0059: an evaluation's times exist up to thirty days from today.
const evaluationDaysAhead = 30;

/**
 * V13-9: the days of each side of Horario, today first. Classes reach the last
 * day a Client can book; the evaluations, today plus thirty days. Both share
 * the chosen day, and a side that does not reach it goes back to today.
 */
export function useScheduleDays() {
  const today = useBoliviaDay();
  const windowDays = bookingWindowDays(useStudioRules(useStaffFetcher()));
  const [chosenDate, setSelectedDate] = useChosenDay(today);
  const [view, setView] = useState<ScheduleView>("classes");
  const datesOf = (side: ScheduleView) =>
    upcomingCivilDates(
      today,
      side === "evaluations" ? evaluationDaysAhead + 1 : Math.max(weekDays, windowDays),
    );
  const dates = datesOf(view);
  // The rule may turn out shorter than the day chosen before it was read.
  const selectedDate = dates.includes(chosenDate) ? chosenDate : today;

  return {
    ...bookingStrip(dates),
    chooseView(side: ScheduleView) {
      if (!datesOf(side).includes(selectedDate)) setSelectedDate(today);
      setView(side);
    },
    /** How far «Otra» goes, for the screen reader. */
    daysAhead: view === "evaluations" ? evaluationDaysAhead : windowDays,
    selectedDate,
    setSelectedDate,
    today,
    view,
  };
}

export type ScheduleDays = ReturnType<typeof useScheduleDays>;
