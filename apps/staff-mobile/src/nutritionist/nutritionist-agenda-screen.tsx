import {
  getListNutritionistAgendaQueryKey,
  useGetCurrentStaffMemberProfile,
  useListNutritionistAgenda,
  type NutritionistAgendaEntryDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  FootScrollView,
  illustrations,
  LoadingState,
  NoticeRow,
  QueryFailure,
  Screen,
  SectionTitle,
  spacing,
  StateScreen,
  upcomingCivilDates,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import type { AttendanceOutcome } from "../ui/attendance-choice";
import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { RootHeader } from "../ui/root-header";
import { dayHeading } from "../ui/session-time";
import { useIsTablet } from "../ui/use-is-tablet";
import { useMinuteClock } from "../ui/use-minute-clock";
import { LaterAppointmentCard } from "./agenda-later-card";
import { NextAppointment } from "./agenda-next-appointment";
import { agendaSections, weekCounts } from "./agenda-sections";
import { AgendaWeek } from "./agenda-week";
import { boliviaToday } from "./nutritionist-format";
import { UnmarkedSection } from "./unmarked-section";
import { useStartedEvaluations } from "./unmarked-evaluations-query";
import { useEvaluationMarks } from "./use-evaluation-marks";

const agendaPageSize = 50;
const saveFailure = "No pudimos guardar la asistencia.";

/**
 * Mi agenda (redesign E-N01–N04, N12; owner round 4 E-N13–N13b): «Sin marcar»
 * on top, the week, the next evaluation (with «¿Asistió…?» from its start),
 * then «Después». A «Sin marcar» row opens the evaluation in place on a phone
 * (N13a, back to «Agenda») and beside the list on a tablet (N13aT).
 */
export function NutritionistAgendaScreen() {
  const navigation = useNavigation<{ navigate: (tab: "AvailabilityTab") => void }>();
  const fetcher = useStaffFetcher();
  const tablet = useIsTablet();
  const profile = useGetCurrentStaffMemberProfile({ fetcher });
  // BG-5: today's ended evaluations stay listed, so their marks can be read.
  const agenda = useListNutritionistAgenda(
    { includeEnded: true, limit: agendaPageSize },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  const started = useStartedEvaluations();
  const queryKeys = [getListNutritionistAgendaQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  // The hero asks «¿Asistió…?» once its start passes, with the screen left open.
  const now = useMinuteClock().getTime();
  const today = boliviaToday(new Date(now));
  const dates = upcomingCivilDates(today, 7);
  const [selectedDate, setSelectedDate] = useState(today);
  const [openId, setOpenId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<true | undefined>();
  const clearSaved = () => setSavedNotice(undefined);
  const saved = useStickyNotice(savedNotice, clearSaved);
  const marks = useEvaluationMarks();
  const close = () => {
    marks.clearFailure();
    setOpenId(null);
  };

  // N13a on a phone: Android's back returns to the agenda, as «Agenda» does.
  useEffect(() => {
    if (tablet || openId === null) return undefined;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setOpenId(null);
      return true;
    });
    return () => subscription.remove();
  }, [openId, tablet]);

  const firstName = profile.data?.status === 200 ? profile.data.data.name.split(" ")[0] : undefined;
  // 10A: over her one column the greeting keeps its edges; over the list beside an evaluation, the screen's.
  const header = (beside: boolean) => (
    <RootHeader
      bell
      eyebrow={`Nutricionista · ${dayHeading(today)}`}
      label="Mi agenda"
      tabletWidth={beside ? undefined : 560}
      title={firstName === undefined ? "Hola" : `Hola, ${firstName}`}
    />
  );

  if (agenda.isPending) {
    return (
      <Screen style={styles.screen}>
        {header(false)}
        <View style={[styles.fill, tablet && styles.tablet]}>
          <LoadingState label="Cargando agenda" />
        </View>
      </Screen>
    );
  }

  if (agenda.isError || agenda.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header(false)}
        <View style={[styles.fill, tablet && styles.tablet]}>
          <QueryFailure
            label="No pudimos cargar tu agenda."
            onRetry={() => void agenda.refetch()}
          />
        </View>
      </Screen>
    );
  }

  const items = agenda.data.data.items;
  const { hero, later, unmarked } = agendaSections({
    agenda: items,
    marks: marks.marks,
    now,
    past: started.data ?? [],
    selectedDate,
    today,
  });
  const opened = unmarked.find((entry) => entry.evaluationId === openId);
  const failure = (entry: NutritionistAgendaEntryDto) =>
    marks.failedId === entry.evaluationId ? (
      <NoticeRow bordered danger message={saveFailure} />
    ) : null;
  const markHero = (outcome: AttendanceOutcome) => {
    if (hero !== undefined) void marks.mark(hero, outcome);
  };
  const markOpened = async (entry: NutritionistAgendaEntryDto, outcome: AttendanceOutcome) => {
    if (await marks.mark(entry, outcome)) {
      setOpenId(null);
      setSavedNotice(true);
    }
  };
  const openedCard =
    opened === undefined ? null : (
      <View style={styles.column}>
        {failure(opened)}
        <NextAppointment
          busy={marks.busyId === opened.evaluationId}
          entry={opened}
          now={now}
          onChoose={(outcome) => void markOpened(opened, outcome)}
          today={today}
          unmarked
        />
      </View>
    );
  const toast =
    saved === null ? null : <BrandToast onClose={clearSaved} title="Asistencia guardada" />;

  if (opened !== undefined && !tablet) {
    return (
      <Screen style={styles.screen}>
        <BackBar back="Agenda" onBack={close} title="Evaluación" />
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          {openedCard}
        </FootScrollView>
      </Screen>
    );
  }

  const unmarkedSection =
    unmarked.length === 0 ? null : (
      <UnmarkedSection
        entries={unmarked}
        onOpen={(entry) => {
          marks.clearFailure();
          setOpenId(entry.evaluationId);
        }}
        selectedId={tablet ? opened?.evaluationId : undefined}
      />
    );
  const week = (
    <AgendaWeek
      counts={weekCounts(items, dates, { marks: marks.marks, now })}
      dates={dates}
      onSelect={setSelectedDate}
      selected={selectedDate}
      today={today}
    />
  );

  // E-N13aT: the list and the week on the left, the chosen evaluation on the right.
  if (opened !== undefined) {
    return (
      <Screen style={styles.screen}>
        {header(true)}
        <FootScrollView
          contentContainerStyle={bodyScroll.content}
          refreshControl={refreshControl}
          style={bodyScroll.scroll}
        >
          <View style={styles.split}>
            <View style={[styles.column, styles.half]}>
              {unmarkedSection}
              {week}
            </View>
            <View style={styles.half}>{openedCard}</View>
          </View>
        </FootScrollView>
        {toast}
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      {header(false)}
      <FootScrollView
        contentContainerStyle={bodyScroll.content}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
      >
        <View style={[styles.column, tablet && styles.tablet]} testID="agenda-column">
          {unmarkedSection}
          {week}
          {hero === undefined ? (
            // E-N04 (N01T keeps the tablet's centred column): the title and the way to her hours.
            <View style={tablet && styles.tablet} testID="agenda-empty-column">
              <StateScreen
                icon="calendar"
                illustration={illustrations.side}
                layout="card"
                primaryAction={{
                  label: "Ver mi disponibilidad",
                  onPress: () => navigation.navigate("AvailabilityTab"),
                }}
                title="No tienes evaluaciones"
              />
            </View>
          ) : (
            <>
              {failure(hero)}
              <NextAppointment
                busy={marks.busyId === hero.evaluationId}
                entry={hero}
                now={now}
                onChoose={markHero}
                today={today}
              />
              {later.length === 0 ? null : (
                <View>
                  <SectionTitle>Después</SectionTitle>
                  <View style={styles.cards}>
                    {later.map((entry, index) => (
                      <LaterAppointmentCard
                        entry={entry}
                        joined={index > 0}
                        key={entry.evaluationId}
                        today={today}
                      />
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </FootScrollView>
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.md },
  column: { gap: spacing.md },
  half: { flex: 1, minWidth: 0 },
  fill: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  // Board N13aT: two equal columns 24 apart.
  split: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xl },
  // iPad: the block and the rows keep a phone-like column instead of stretching.
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
});
