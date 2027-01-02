import {
  formatListDate,
  getGetAssistantClientOverviewQueryKey,
  getListAssistantClientBookingsQueryKey,
  listSessionAvailability,
  type AssistantClientBookingDto,
  type SessionAvailabilityDto,
} from "@pilates/api-contracts";
import {
  NoticeRow,
  colors,
  radii,
  boliviaCivilDate,
  civilDateRange,
  ClassRow,
  ExceptionPill,
  FootScrollView,
  formatTimeRange,
  hasStarted,
  LoadingState,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { bodyScroll, CardLabel, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import { bookingRefusalOf } from "./booking-refusals";
import { BackBar } from "../ui/back-bar";
import { reservationsLabel } from "../ui/capacity-text";
import { startTime } from "../ui/session-time";
import { ReviewColumn } from "../ui/review-column";
import { useShowClientBookings } from "./show-client-bookings";
import type { ClientContext } from "./client-overview-screen";

type RescheduleNavigation = {
  goBack: () => void;
};

// Same-day alternatives at the Booking's own Branch: an Assistant may only
// reschedule between Sessions at Branches assigned to them, and the current
// Branch is the one they are already acting at.
async function loadSameDayAlternatives(
  fetcher: typeof globalThis.fetch,
  booking: AssistantClientBookingDto,
): Promise<SessionAvailabilityDto[]> {
  const { from, until } = civilDateRange(boliviaCivilDate(new Date(booking.startsAt)));
  const now = new Date();
  const response = await listSessionAvailability(
    { branchId: booking.branchId, from, until, limit: 100 },
    undefined,
    fetcher,
  );
  // A failed read is an error, never a day with no other classes.
  if (response.status !== 200) throw new Error("same_day_classes_failed");
  return response.data
    .filter(
      (session) =>
        session.id !== booking.sessionId &&
        session.availableSeats > 0 &&
        !hasStarted(session.startsAt, now),
    )
    .sort((left, right) => left.startsAt.localeCompare(right.startsAt));
}

export function AssistantRescheduleScreen({
  route,
}: {
  route: { params: ClientContext & { booking: AssistantClientBookingDto } };
}) {
  const { booking, clientId, clientName, clientPhoto } = route.params;
  // Redesign E-R12: no «Viendo reservas de» banner, the back label names her.
  const showClientBookings = useShowClientBookings();
  const navigation = useNavigation<RescheduleNavigation>();
  const fetcher = useStaffFetcher();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const queryClient = useQueryClient();
  const alternatives = useQuery({
    queryFn: () => loadSameDayAlternatives(fetcher, booking),
    queryKey: ["assistant-reschedule-alternatives", booking.bookingId],
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const confirm = async () => {
    if (selectedId === null || booking.bookingId === undefined) return;
    const target = alternatives.data?.find((session) => session.id === selectedId);
    if (target === undefined) return;
    setSubmitting(true);
    setFailure(null);
    try {
      const rescheduled = await api.rescheduleBooking(booking.bookingId, selectedId);
      showClientBookings({
        clientId,
        clientName,
        clientPhoto,
        confirmed: {
          bookingId: rescheduled.id,
          classTypeName: target.classTypeName,
          startsAt: target.startsAt,
          endsAt: target.endsAt,
        },
      });
    } catch (error) {
      const code = error instanceof AssistantApiError ? error.code : null;
      // OBS19: cancelled meanwhile; her Bookings reload so it leaves the list.
      if (code === "booking_not_reschedulable") {
        setFailure("Esta reserva ya no está activa.");
        void queryClient.invalidateQueries({
          queryKey: getListAssistantClientBookingsQueryKey(clientId),
        });
        void queryClient.invalidateQueries({
          queryKey: getGetAssistantClientOverviewQueryKey(clientId),
        });
        return;
      }
      setFailure(
        code === "booking_access_denied"
          ? "Solo puedes cambiar la clase entre tus sucursales."
          : code === "session_full"
            ? "La clase ya no tiene lugares."
            : (bookingRefusalOf(error) ?? "No pudimos cambiar la clase. Inténtalo de nuevo."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const options = alternatives.data ?? [];
  const offered = !alternatives.isPending && !alternatives.isError && options.length > 0;

  // R18: the day they all share, as her own app says it.
  const day = formatListDate(boliviaCivilDate(new Date(booking.startsAt)));

  // E-R12: the band stays put; the choice and its button scroll under it.
  return (
    <Screen style={styles.screen}>
      {/* Redesign E-R12 (rule 1): back to her bookings, «Reservas de …». */}
      <BackBar
        column
        back={clientName.trim() === "" ? undefined : `Reservas de ${clientName.split(" ")[0]}`}
        onBack={() => navigation.goBack()}
        title="Cambiar clase"
      />
      <ReviewColumn>
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <View style={styles.current}>
            <CardLabel>Reserva actual</CardLabel>
            <Text variant="titulo-fila">{booking.classTypeName}</Text>
            <Text variant="secundario">
              {`${booking.trainerName} · ${day}, ${formatTimeRange(booking.startsAt, booking.endsAt)}`}
            </Text>
          </View>
          {alternatives.isPending ? (
            <LoadingState label="Cargando alternativas" />
          ) : alternatives.isError ? (
            <QueryFailure
              label="No pudimos cargar las clases del día."
              onRetry={() => void alternatives.refetch()}
            />
          ) : options.length === 0 ? (
            <View style={styles.card}>
              <Text variant="cuerpo">No hay otras clases disponibles ese día.</Text>
            </View>
          ) : (
            <RowCard heading={`Otras clases del ${day}`} testID="reschedule-options">
              {options.map((session) => (
                <RescheduleOption
                  key={session.id}
                  onPress={() => setSelectedId(session.id)}
                  selected={session.id === selectedId}
                  session={session}
                />
              ))}
            </RowCard>
          )}
          {failure !== null && !offered ? <NoticeRow bordered danger message={failure} /> : null}
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          {offered ? (
            <View style={bodyScroll.end} testID="reschedule-actions">
              {failure !== null ? <NoticeRow bordered danger message={failure} /> : null}
              <PrimaryButton
                busy={submitting}
                disabled={selectedId === null}
                label="Confirmar cambio"
                onPress={() => void confirm()}
              />
            </View>
          ) : null}
        </FootScrollView>
      </ReviewColumn>
    </Screen>
  );
}

/**
 * One same-day class to move to (E-R12): the class row with its type bar and
 * Lora time, «N/M reservas» as a pill; once chosen it is filled 600 with
 * white words and a white pill (audit SB-04).
 */
function RescheduleOption({
  onPress,
  selected,
  session,
}: {
  onPress: () => void;
  selected: boolean;
  session: SessionAvailabilityDto;
}) {
  return (
    <Pressable
      accessibilityLabel={`${session.classTypeName} ${formatTimeRange(session.startsAt, session.endsAt)}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
    >
      <ClassRow
        detail={session.trainerName}
        end={
          // Owner answer 13: «5/8 reservas», as everywhere in the staff app.
          <ExceptionPill style={styles.places} tone={selected ? "white" : "outline"}>
            {reservationsLabel(session)}
          </ExceptionPill>
        }
        selected={selected}
        testID="class-option-row"
        time={startTime(session.startsAt, session.endsAt)}
        title={session.classTypeName}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, paddingVertical: spacing.md },
  // The booking she leaves: a soft 50 inset, not a card to tap.
  current: {
    ...surfaces.soft,
    backgroundColor: colors.background,
    borderRadius: radii.card,
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  // R05: level with the class beside it.
  places: { alignSelf: "center" },
  screen: { paddingHorizontal: spacing.lg },
});
