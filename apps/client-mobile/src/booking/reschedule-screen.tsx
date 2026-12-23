import {
  formatListDate,
  listSessionAvailability,
  listUpcomingBookings,
  rescheduleBooking,
  useListBranches,
  type SessionAvailabilityDto,
  type UpcomingBookingDto,
} from "@pilates/api-contracts";
import {
  ClassList,
  ClassThumb,
  FadeScrollView,
  formatStartTime,
  illustrations,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SectionTitle,
  spacing,
  StatePill,
  StateScreen,
  TabletColumn,
  TabletColumns,
  Text,
  useLoadFailed,
} from "@pilates/mobile-core";
import { actionFailure } from "./action-failure";
import { currentBookingDetail, otherClassesCopy } from "./reschedule-copy";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { useBackLabel } from "../ui/back-label";
import { bookingRejectionMessage, problemCode } from "./booking-rejection-copy";
import { RescheduleLoading } from "./booking-loading";
import { RescheduleOption, RescheduleOptions } from "./reschedule-option";
import type { ConfirmedBooking } from "./session-detail-screen";
import { boliviaCivilDate, civilDateRange, hasStarted } from "@pilates/mobile-core";

type RescheduleNavigation = {
  goBack: () => void;
  navigate: (screen: "MyBookings", params: { confirmed: ConfirmedBooking }) => void;
};

async function loadSameDayAlternatives(
  fetcher: typeof globalThis.fetch,
  branchIds: string[],
  booking: UpcomingBookingDto,
): Promise<SessionAvailabilityDto[]> {
  const { from, until } = civilDateRange(boliviaCivilDate(new Date(booking.startsAt)));
  const now = new Date();
  const [lists, own] = await Promise.all([
    Promise.all(
      branchIds.map((branchId) =>
        listSessionAvailability({ branchId, from, until, limit: 100 }, undefined, fetcher),
      ),
    ),
    listUpcomingBookings(undefined, fetcher),
  ]);
  // Tester iPad 2c: every class she already holds a booking for is left out,
  // not only the one she is moving.
  const held = new Set([booking.sessionId]);
  if (own.status === 200) {
    for (const item of own.data) if (item.kind === "booking") held.add(item.sessionId);
  }

  return lists
    .flatMap((response) => (response.status === 200 ? response.data : []))
    .filter(
      (session) =>
        !held.has(session.id) && session.availableSeats > 0 && !hasStarted(session.startsAt, now),
    )
    .sort((left, right) => left.startsAt.localeCompare(right.startsAt));
}

export function RescheduleScreen({
  route,
}: {
  route: { params: { booking: UpcomingBookingDto } };
}) {
  const { booking } = route.params;
  // E7: the list names the booking's own day.
  const dayCopy = otherClassesCopy(
    boliviaCivilDate(new Date(booking.startsAt)),
    boliviaCivilDate(new Date()),
  );
  const navigation = useNavigation<RescheduleNavigation>();
  // Audit CD-08 (C06): the back control names the screen she came from.
  const backLabel = useBackLabel();
  const fetcher = useClientFetcher();
  const branches = useListBranches({ fetcher });
  const branchIds = branches.data?.status === 200 ? branches.data.data.map((b) => b.id) : [];
  const alternatives = useQuery({
    enabled: branchIds.length > 0,
    queryFn: () => loadSameDayAlternatives(fetcher, branchIds, booking),
    queryKey: ["reschedule-alternatives", booking.bookingId, branchIds],
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // One key per confirmation screen, so a second tap replays the same move.
  const idempotencyKey = useRef(randomUUID());

  const confirm = async () => {
    if (selectedId === null || booking.bookingId === undefined) return;
    const target = alternatives.data?.find((session) => session.id === selectedId);
    if (target === undefined) return;
    setSubmitting(true);
    setFailure(null);
    try {
      const response = await rescheduleBooking(
        booking.bookingId,
        {
          body: JSON.stringify({ targetSessionId: selectedId }),
          headers: {
            "Content-Type": "application/json",
            "idempotency-key": idempotencyKey.current,
          },
        },
        fetcher,
      );

      if (response.status === 201) {
        navigation.navigate("MyBookings", {
          confirmed: {
            bookingId: response.data.id,
            classTypeName: target.classTypeName,
            startsAt: target.startsAt,
            endsAt: target.endsAt,
            rescheduled: true,
            subscriptionId: response.data.subscriptionId,
          },
        });
        return;
      }
      setFailure(
        bookingRejectionMessage(problemCode(response.data)) ??
          "No pudimos reprogramar la reserva. Inténtalo de nuevo.",
      );
    } catch (error) {
      setFailure(actionFailure("No pudimos reprogramar la reserva.", error));
    } finally {
      setSubmitting(false);
    }
  };

  // Without the branches the day's classes are never asked for, so their
  // failure is said first and is what «Reintentar» asks again.
  const branchesFailed = useLoadFailed(branches);
  const failed =
    branchesFailed ||
    alternatives.isError ||
    (alternatives.isPending && alternatives.fetchStatus === "paused");
  const loading = !failed && (branches.isPending || alternatives.isPending);
  const options = alternatives.data ?? [];
  const bookingDay = boliviaCivilDate(new Date(booking.startsAt));
  const currentWhen = `${bookingDay === boliviaCivilDate(new Date()) ? "Hoy" : formatListDate(bookingDay)} · ${formatStartTime(booking.startsAt)}`;
  const currentDetail = currentBookingDetail(booking);

  return (
    <Screen style={styles.screen}>
      <ScreenTopBar
        backLabel={backLabel}
        fullBleed
        onBack={() => navigation.goBack()}
        title="Reprogramar clase"
      />
      <FadeScrollView contentContainerStyle={styles.content}>
        {/* 06T: the booking on a 300 pt column, today's other classes beside it. */}
        <TabletColumns
          left={
            <View>
              <SectionTitle>Tu reserva actual</SectionTitle>
              {/* Audit CD-07 (C06): the booking as a class row of a card. */}
              <ClassList testID="reschedule-current">
                <View
                  accessibilityLabel={`${currentWhen}, ${booking.classTypeName}, ${currentDetail}${options.length === 0 ? "" : ", Se reemplaza"}`}
                  accessible
                  style={styles.currentRow}
                >
                  <ClassThumb classType={booking.classTypeName} />
                  <View style={styles.currentBody}>
                    <Text variant="titulo-lista">{currentWhen}</Text>
                    <Text variant="compacto-600">{booking.classTypeName}</Text>
                    <Text variant="secundario">{currentDetail}</Text>
                    {options.length === 0 ? null : (
                      <StatePill style={styles.replaced}>Se reemplaza</StatePill>
                    )}
                  </View>
                </View>
              </ClassList>
            </View>
          }
          leftWidth={300}
          right={
            <>
              {loading ? (
                <RescheduleLoading />
              ) : failed ? (
                <QueryFailure
                  label="No pudimos cargar las clases del día."
                  onRetry={() =>
                    void (branchesFailed ? branches.refetch() : alternatives.refetch())
                  }
                />
              ) : options.length === 0 ? (
                <StateScreen
                  icon="calendar"
                  illustration={illustrations.side}
                  layout="inList"
                  note="Tu reserva sigue en pie. Si no puedes asistir, escríbenos al estudio."
                  // Round 2 (C06b, 06Tb): a finished flow ends with «Listo».
                  primaryAction={{
                    label: "Listo",
                    onPress: () => navigation.goBack(),
                  }}
                  title={dayCopy.empty}
                />
              ) : (
                <View>
                  <SectionTitle>{dayCopy.title}</SectionTitle>
                  <RescheduleOptions>
                    {options.map((session) => (
                      <RescheduleOption
                        key={session.id}
                        onPress={() => setSelectedId(session.id)}
                        selected={session.id === selectedId}
                        session={session}
                      />
                    ))}
                  </RescheduleOptions>
                </View>
              )}
            </>
          }
        />
        {/* Audit CD-10 (06T): on a tablet the note and the button sit under both
            columns, in their own centred column; on a phone they end the list. */}
        <TabletColumn gap={spacing.md} testID="reschedule-footer-column" width={480}>
          {/* C06f–C06j: the refusal's aviso strip between the options and the footer. */}
          {failure !== null ? (
            <NoticeRow danger message={failure} testID="reschedule-failure" />
          ) : null}
          {!failed && options.length > 0 ? (
            // Round 2 (C06, C06n): only the button ends the list, disabled
            // until a class is picked, with no line above or under it.
            <View style={styles.end} testID="reschedule-footer">
              <PrimaryButton
                busy={submitting}
                disabled={selectedId === null}
                label="Confirmar cambio"
                onPress={() => void confirm()}
                testID="reschedule-confirm"
              />
            </View>
          ) : null}
        </TabletColumn>
      </FadeScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm, marginTop: spacing.sm },
  content: { gap: spacing.md, paddingBottom: spacing.lg },
  currentBody: { flex: 1, gap: 1, minWidth: 0 },
  currentRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.smLg,
  },
  replaced: { marginTop: spacing.xs },
  screen: { gap: spacing.md },
});
