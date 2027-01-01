import {
  useListAdministratorSessions,
  useListBranches,
  useListClassTypes,
  useListSessionAvailability,
  type SessionAvailabilityDto,
} from "@pilates/api-contracts";
import {
  civilDateRange,
  DetailPanel,
  FootScrollView,
  formatTimeRange,
  hasStarted,
  illustrations,
  ListDetail,
  LoadingState,
  OtherDateSheet,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  surfaces,
  upcomingCivilDates,
  useListDetail,
  useBoliviaDay,
  useChosenDay,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { BranchField } from "../ui/branch-field";
import { fewPlacesOrBooked, fullLabel, isFull, sessionCapacity } from "../ui/capacity-text";
import { DayStrip, DayStripAction } from "../ui/day-strip";
import { FilterChips } from "../ui/filter-chips";
import { SessionRow } from "../ui/session-row";
import { useIsTablet } from "../ui/use-is-tablet";
import { CancelSessionScreen } from "./cancel-session-screen";
import { TodayHero } from "../ui/today-hero";
import { splitNextClass } from "../trainer/next-class";
import {
  allCancelledTitle,
  countLabel,
  dayHeading,
  noClassesOfType,
  startTime,
} from "../ui/session-time";

export type CancellableSession = SessionAvailabilityDto & { branchName: string };

type CancelClassNavigation = {
  goBack: () => void;
  navigate: (screen: "CancelSession", params: { session: CancellableSession }) => void;
};

const allClassTypes = "all";
const everyBranch = "all";
// Walkthrough 23: cancelling reaches the 30 days the schedule is published for.
const horizonDays = 30;
// Six days and «Otra» share the strip (S13).
const stripDays = 6;

/** S13 Cancelar una clase (v2), for the Administrator and the Coordinator. */
export function CancelClassScreen() {
  const navigation = useNavigation<CancelClassNavigation>();
  const fetcher = useStaffFetcher();
  const today = useBoliviaDay();
  const days = useMemo(() => upcomingCivilDates(today, horizonDays), [today]);
  const [selectedDate, setSelectedDate] = useChosenDay(today);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [classTypeId, setClassTypeId] = useState(allClassTypes);
  const [choosingDate, setChoosingDate] = useState(false);

  const branches = useListBranches({ fetcher });
  const classTypes = useListClassTypes({ fetcher });
  const branchList = branches.data?.status === 200 ? branches.data.data : [];
  const allBranches = selectedBranchId === everyBranch;
  const branch = branchList.find((candidate) => candidate.id === selectedBranchId) ?? branchList[0];
  const { from, until } = civilDateRange(selectedDate);
  const branchSessions = useListSessionAvailability(
    { branchId: branch?.id ?? "", from, until, limit: 100, includeCancelled: true },
    {
      fetcher,
      query: { enabled: branch !== undefined && !allBranches, refetchOnMount: "always" },
    },
  );
  // API-002: an Administrator acts on every Branch, so one search spans them.
  const everySession = useListAdministratorSessions(
    { from, until, limit: 100, includeCancelled: true },
    { fetcher, query: { enabled: allBranches, refetchOnMount: "always" } },
  );
  const sessions = allBranches ? everySession : branchSessions;
  // Audit E1 (decision 7, H02T): on a tablet the chosen class's cancellation stands beside the list.
  const tablet = useIsTablet();
  const loadedNow = new Date();
  const cancellable = (sessions.data?.status === 200 ? sessions.data.data : []).filter(
    (session) =>
      (classTypeId === allClassTypes || session.classTypeId === classTypeId) &&
      (session.cancellation ?? null) === null &&
      !hasStarted(session.startsAt, loadedNow),
  );
  // E-D12aT: the list stretches with its hero until a class is chosen.
  const panel = useListDetail(
    cancellable.map((session) => session.id),
    `${selectedBranchId}|${selectedDate}|${classTypeId}`,
    { autoPick: false },
  );
  // A cancelled class leaves the list before «Clase cancelada» shows: keep it.
  const [lastChosen, setLastChosen] = useState<(typeof cancellable)[number] | null>(null);
  const split = tablet && panel.chosenId !== null;

  const header = <BackBar onBack={() => navigation.goBack()} title="Cancelar una clase" />;
  if (branches.isPending || classTypes.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando sucursales" />
      </Screen>
    );
  }
  if (branches.isError || branch === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar las sucursales."
          onRetry={() => void branches.refetch()}
        />
      </Screen>
    );
  }

  const classTypeList = classTypes.data?.status === 200 ? classTypes.data.data : [];
  const typeName = classTypeList.find((classType) => classType.id === classTypeId)?.name;
  const now = new Date();
  // FIX-090: cancelled classes come too, only to tell an all-cancelled day apart.
  const ofType = (sessions.data?.status === 200 ? sessions.data.data : []).filter(
    (session) => classTypeId === allClassTypes || session.classTypeId === classTypeId,
  );
  const visible = ofType.filter(
    (session) => (session.cancellation ?? null) === null && !hasStarted(session.startsAt, now),
  );
  const allCancelled =
    ofType.length > 0 && ofType.every((session) => (session.cancellation ?? null) !== null);
  const strip = days.slice(0, stripDays);
  const later = days.slice(stripDays);
  const pickedLater = later.includes(selectedDate);
  const isToday = selectedDate === today;
  const day = splitNextClass(visible, isToday, now);
  // E-D14T (audit SC-14): beside the panel the «Próxima» hero stays (tapping it
  // chooses it); the other classes are rows, the chosen one filled.
  const { next, rest } = day;
  const branchNameOf = (session: (typeof visible)[number]) =>
    allBranches ? session.branchName : branch.name;
  const openSession = (session: (typeof visible)[number]) =>
    tablet
      ? panel.choose(session.id)
      : navigation.navigate("CancelSession", {
          session: { ...session, branchName: branchNameOf(session) },
        });
  const listedChosen = visible.find((session) => session.id === panel.chosenId);
  if (listedChosen !== undefined && listedChosen !== lastChosen) setLastChosen(listedChosen);
  const chosen =
    listedChosen ?? (lastChosen?.id === panel.chosenId ? (lastChosen ?? undefined) : undefined);

  const listColumn = (
    <>
      {header}
      {/* E-D12: the Branch, the days and the class types share one closed card. */}
      <View style={styles.filters} testID="cancel-class-filters">
        <BranchField
          allLabel="Todas las sucursales"
          cardInset={spacing.md}
          onSelect={setSelectedBranchId}
          options={branchList}
          selectedId={allBranches ? everyBranch : branch.id}
          selectedName={allBranches ? "Todas las sucursales" : branch.name}
        />
        <DayStrip
          dates={strip}
          onSelect={setSelectedDate}
          outlined
          selected={selectedDate}
          tall
          testIDPrefix="cancel-class-day"
          today={today}
          trailing={
            <DayStripAction
              accessibilityLabel="Elegir otra fecha, hasta 30 días"
              label={pickedLater ? (dayHeading(selectedDate).split(" ")[1] ?? "Otra") : "Otra"}
              onPress={() => setChoosingDate(true)}
              outlined
              selected={pickedLater}
              tall
              testID="cancel-class-other"
            />
          }
        />
        <FilterChips
          cardInset={spacing.md}
          onSelect={setClassTypeId}
          options={[
            { id: allClassTypes, label: "Todas" },
            ...classTypeList.map((classType) => ({ id: classType.id, label: classType.name })),
          ]}
          selected={classTypeId}
        />
      </View>
      {sessions.isPending ? (
        <LoadingState label="Cargando clases" />
      ) : readFailed(sessions) ? (
        <QueryFailure
          label="No pudimos cargar las clases."
          onRetry={() => void sessions.refetch()}
        />
      ) : visible.length === 0 ? (
        // STA-035: on a short phone the button scrolls clear of the bar.
        <FootScrollView
          contentContainerStyle={styles.list}
          style={bodyScroll.scroll}
          testID="cancel-class-empty"
        >
          {typeName === undefined ? (
            <StateScreen
              figureSize={104}
              icon="calendar"
              illustration={illustrations.empty}
              layout="inList"
              textAction={{ label: "Elegir otra fecha", onPress: () => setChoosingDate(true) }}
              title={
                allCancelled
                  ? allCancelledTitle(selectedDate, today)
                  : isToday
                    ? "Hoy no hay clases para cancelar"
                    : "Este día no hay clases"
              }
            />
          ) : (
            <StateScreen
              figureSize={104}
              icon="calendar"
              illustration={illustrations.empty}
              layout="inList"
              primaryAction={{
                label: "Ver todas las clases",
                onPress: () => setClassTypeId(allClassTypes),
              }}
              title={noClassesOfType(selectedDate, today, typeName)}
            />
          )}
        </FootScrollView>
      ) : (
        <FootScrollView contentContainerStyle={styles.list} style={bodyScroll.scroll}>
          {next === undefined ? null : (
            <TodayHero
              // Rule 13: the class's white drawing on the right of the card.
              classType={next.classTypeName}
              accessibilityLabel={`${next.classTypeName} ${formatTimeRange(next.startsAt, next.endsAt)}${allBranches ? ` · ${branchNameOf(next)}` : ""}, ${next.trainerName}, ${sessionCapacity(next).label}`}
              // E-D12a: one branch is in the filters already, «Daniela Ortiz».
              detail={
                allBranches ? `${branchNameOf(next)} · ${next.trainerName}` : next.trainerName
              }
              detailIcon={allBranches ? "pin" : "person"}
              now={now}
              smallFigure
              onPress={() => openSession(next)}
              places={isFull(next) ? fullLabel : fewPlacesOrBooked(next)}
              placesChevron
              selected={split && next.id === panel.chosenId}
              startsAt={next.startsAt}
              testID={`cancel-class-card-${next.id}`}
              title={`${startTime(next.startsAt, next.endsAt)} · ${next.classTypeName}`}
            />
          )}
          <RowCard
            label={`${dayHeading(selectedDate)} · ${countLabel(visible.length, "clase", "clases")}`}
            testID="class-list"
          >
            {rest.map((session) => {
              const branchName = allBranches ? session.branchName : branch.name;
              return (
                <SessionRow
                  accessibilityLabel={`${session.classTypeName} ${formatTimeRange(session.startsAt, session.endsAt)}${allBranches ? ` · ${branchName}` : ""}, ${session.trainerName}, ${sessionCapacity(session).label}`}
                  key={session.id}
                  onPress={() => openSession(session)}
                  seats={session}
                  selected={split && session.id === panel.chosenId}
                  subtitle={
                    allBranches ? `${session.trainerName} · ${branchName}` : session.trainerName
                  }
                  testID={`cancel-class-card-${session.id}`}
                  time={startTime(session.startsAt, session.endsAt)}
                  title={session.classTypeName}
                />
              );
            })}
          </RowCard>
        </FootScrollView>
      )}
    </>
  );
  const dateSheet = (
    <OtherDateSheet
      columns={4}
      dates={later}
      onClose={() => setChoosingDate(false)}
      onSelect={(date) => {
        setSelectedDate(date);
        setChoosingDate(false);
      }}
      selected={selectedDate}
      testIDPrefix="cancel-class-other"
      visible={choosingDate}
    />
  );

  if (split && chosen !== undefined) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <CancelSessionScreen
                key={chosen.id}
                route={{
                  params: {
                    besideList: allBranches ? "every-branch" : "one-branch",
                    session: { ...chosen, branchName: branchNameOf(chosen) },
                  },
                }}
              />
            </DetailPanel>
          }
          list={listColumn}
        />
        {dateSheet}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {listColumn}
      {dateSheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    ...surfaces.outlined,
    gap: spacing.smLg,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: spacing.xs,
  },
  list: { ...bodyScroll.content, paddingTop: 0 },
  screen: { gap: spacing.smLg, paddingHorizontal: spacing.lg },
});
