import {
  ClassList,
  formatSessionDate,
  formatTimeRange,
  civilDateRange,
  OtherDateSheet,
  QueryFailure,
  spacing,
  SectionTitle,
  FootScrollView,
} from "@pilates/mobile-core";
import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BrowseLoading } from "./booking-loading";
import { BrowseEmptyState, useScheduleComingSoon } from "./browse-empty-state";
import { BranchSheet, ClassTypeStrip, DayStrip, DayStripOther } from "./browse-filters";
import { dayBackFromFreeze, FrozenDayCard, FrozenLegend, isFrozen } from "./frozen-day";
import { pauseOn } from "./paused-days";
import { placesWords, SessionRow } from "./session-row";
import { allClassTypes, type BrowseState } from "./use-browse-sessions";

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** C03's days, with «Otra» past seven and the Freeze's legend. */
export function BrowseDays({ state }: { state: BrowseState }) {
  const { dates, later, pause, pauses, pickedLater, selectedDate } = state;
  // The nearest one she can see, while the chosen day is free.
  const named =
    pause === null ? pauses.find((span) => dates.some((date) => isFrozen(date, span))) : undefined;
  return (
    <>
      <DayStrip
        booked={(date) => state.booked.has(date)}
        dates={state.strip}
        frozen={(date) => pauseOn(date, pauses) !== null}
        onSelect={state.setSelectedDate}
        selected={selectedDate}
        today={state.today}
        trailing={
          later.length === 0 ? undefined : (
            <DayStripOther
              accessibilityLabel={`Elegir otra fecha, hasta ${state.windowDays} días`}
              label={pickedLater ? String(Number(selectedDate.slice(8, 10))) : "Otra"}
              onPress={() => state.setChoosingDate(true)}
              selected={pickedLater}
            />
          )
        }
      />
      {named === undefined ? null : <FrozenLegend freeze={named} />}
    </>
  );
}

/** The Branch list under the picker, while it is open. */
export function BrowseBranchSheet({ state }: { state: BrowseState }) {
  if (!state.choosingBranch) return null;
  return (
    <BranchSheet
      branches={state.branchList}
      onSelect={(id) => {
        state.setSelectedBranchId(id);
        state.setChoosingBranch(false);
      }}
      selectedId={state.branchId}
    />
  );
}

/** The Class Type chips; a tablet wraps them (03T). None while no schedule is out (C03s). */
export function BrowseTypes({ state, wrap }: { state: BrowseState; wrap?: boolean }) {
  const comingSoon = useScheduleComingSoon(state);
  if (comingSoon) return null;
  return (
    <ClassTypeStrip
      onSelect={state.setClassTypeId}
      options={[
        { id: allClassTypes, label: "Todas" },
        ...state.classTypeList.map((classType) => ({ id: classType.id, label: classType.name })),
      ]}
      selected={state.classTypeId}
      wrap={wrap}
    />
  );
}

/** S13's later days, past the strip. */
export function BrowseOtherDate({ state }: { state: BrowseState }) {
  return (
    <OtherDateSheet
      dates={state.later}
      dayVariant="titulo-lista"
      onClose={() => state.setChoosingDate(false)}
      onSelect={(date) => {
        state.setSelectedDate(date);
        state.setChoosingDate(false);
      }}
      selected={state.selectedDate}
      testIDPrefix="browse-other"
      visible={state.choosingDate}
    />
  );
}

/**
 * The chosen day's classes, or why there are none. A phone scrolls each
 * state on its own; the tablet's list panel already scrolls (`scroll`
 * false). `selectedId` marks the class open beside the list (03T).
 */
export function BrowseBody({
  onOpen,
  onOpenFreeze,
  scroll = true,
  selectedId = null,
  state,
}: {
  onOpen: (sessionId: string) => void;
  onOpenFreeze: () => void;
  scroll?: boolean;
  selectedId?: string | null;
  state: BrowseState;
}) {
  const { pause, refreshControl, selectedDate, visibleSessions } = state;
  const scrolled = (style: object, child: ReactNode, testID?: string) =>
    scroll ? (
      <FootScrollView contentContainerStyle={style} refreshControl={refreshControl} testID={testID}>
        {child}
      </FootScrollView>
    ) : (
      <Fragment>{child}</Fragment>
    );

  if (pause !== null) {
    return scrolled(
      styles.list,
      <FrozenDayCard
        backOn={dayBackFromFreeze(pause, state.dates)}
        day={selectedDate}
        freeze={pause}
        onOpenFreeze={state.pauseOnPlan ? onOpenFreeze : null}
        onShowDay={state.setSelectedDate}
      />,
    );
  }
  if (state.loading) return <BrowseLoading />;
  if (state.failed) {
    return <QueryFailure label="No pudimos cargar las clases." onRetry={state.refetch} />;
  }
  if (visibleSessions.length === 0) {
    return scrolled(
      styles.empty,
      <BrowseEmptyState
        beside={!scroll}
        branchId={state.branchId}
        classTypeId={state.classTypeId}
        classTypeName={state.classTypeList.find((type) => type.id === state.classTypeId)?.name}
        dates={state.dates}
        onSelectDate={state.setSelectedDate}
        onShowAll={() => state.setClassTypeId(allClassTypes)}
        selectedDate={selectedDate}
        today={state.today}
      />,
    );
  }
  return scrolled(
    styles.list,
    <>
      {/* Redesign C03: the day as the list's title, its count on the right on a
          phone; round 2 (03T, 03Tr) drops the count on a tablet. */}
      <SectionTitle
        gap={0}
        right={
          !scroll
            ? undefined
            : visibleSessions.length === 1
              ? "1 clase"
              : `${visibleSessions.length} clases`
        }
        testID="browse-day-header"
      >
        {capitalized(formatSessionDate(civilDateRange(selectedDate).from))}
      </SectionTitle>
      <ClassList testID="browse-session-group">
        {visibleSessions.map((session) => {
          const row = (
            <SessionRow
              accessibilityLabel={`${session.classTypeName} ${formatTimeRange(session.startsAt, session.endsAt)}, ${session.trainerName}, ${placesWords(session.availableSeats)}`}
              key={session.id}
              onPress={() => onOpen(session.id)}
              selected={!scroll && session.id === selectedId}
              session={session}
              testID={`session-card-${session.id}`}
            />
          );
          // 03T: the class open in the detail panel is filled (SessionRow `selected`).
          return scroll ? (
            row
          ) : (
            <View key={session.id} testID={`session-row-${session.id}`}>
              {row}
            </View>
          );
        })}
      </ClassList>
    </>,
    "browse-sessions-scroll",
  );
}

const styles = StyleSheet.create({
  // C03: the day's date is a white strip card above its classes.
  empty: { flexGrow: 1, paddingBottom: spacing.xxl, paddingTop: spacing.xxs },
  list: { gap: spacing.smLg, paddingBottom: spacing.xxl, paddingTop: spacing.xxs },
});
