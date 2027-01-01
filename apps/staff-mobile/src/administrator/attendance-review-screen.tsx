import {
  type AdministratorRosterBookingDto,
  type AnswerAttendanceReviewDtoAnswer,
  formatListDate,
  formatMoney,
  useGetAdministratorSessionRoster,
  useGetSession,
  useListAttendanceReviews,
} from "@pilates/api-contracts";
import {
  ClientFace,
  EmphasisCard,
  EmptyState,
  FootScrollView,
  formatStartTime,
  LoadingState,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  SectionTitle,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { type ReactNode, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { AttendanceReviewParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard, SoftNote } from "../ui/card-pieces";
import { reservationsLabel } from "../ui/capacity-text";
import { PersonRow, personRowLine } from "../ui/person-row";
import { ReviewColumn } from "../ui/review-column";
import { AdministratorApiError, createAdministratorApi } from "./administrator-api";
import { FailureNotice, firstNameOf, RowTag } from "./review-pieces";

const answerRefusals: Readonly<Record<string, string>> = {
  attendance_review_answered: "Esta asistencia ya fue respondida.",
  attendance_review_not_found: "Esta asistencia ya no está en revisión.",
  attendance_review_paid: "El sueldo de esta clase ya se pagó.",
};

const answerRefusal = (error: unknown) =>
  (error instanceof AdministratorApiError && error.code !== null
    ? answerRefusals[error.code]
    : undefined) ?? "No pudimos guardar la respuesta.";

/** «Jue 26 nov · 18:00», the hero's eyebrow (E-D41a). */
const classMoment = (startsAt: string) => {
  const date = formatListDate(startsAt);
  return `${date.charAt(0).toUpperCase()}${date.slice(1)} · ${formatStartTime(startsAt)}`;
};

/** What each answer pays; V03-07 A: half of the class may already be paid. */
const consequencesOf = (missingCentavos: number | null) =>
  missingCentavos === null
    ? {
        someone: "Se le paga la clase completa, según las reservas.",
        nobody: "Se le paga la mitad (50 %).",
      }
    : {
        someone: `Ya se pagó la mitad: faltan ${formatMoney(missingCentavos)}, que se pagan aparte.`,
        nobody: "Ya se pagó la mitad: no falta nada.",
      };

/**
 * E-D41a/D41aT «Clase»: what the Trainer marked against the front desk's
 * empty arrivals, then «¿Asistió alguien a esta clase?». «Sí» pays the class
 * in full, «No» pays half; either answer returns to where she came from.
 */
export function AttendanceReviewScreen({ route }: { route: { params: AttendanceReviewParams } }) {
  const { sessionId } = route.params;
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useStaffFetcher();
  const api = useMemo(() => createAdministratorApi(fetcher), [fetcher]);
  const queryClient = useQueryClient();
  const reviews = useListAttendanceReviews({ fetcher, query: { refetchOnMount: "always" } });
  const session = useGetSession(sessionId, { fetcher });
  const roster = useGetAdministratorSessionRoster(sessionId, { fetcher });
  const [answering, setAnswering] = useState<AnswerAttendanceReviewDtoAnswer | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const header = <BackBar column onBack={() => navigation.goBack()} title="Clase" />;
  const frame = (body: ReactNode) => (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>{body}</ReviewColumn>
    </Screen>
  );
  const items = reviews.data?.status === 200 ? reviews.data.data.items : undefined;
  const review = items?.find((item) => item.sessionId === sessionId && item.answer === null);
  // A list read before the notice came does not hold it yet: only a fresh one
  // says that the review is over.
  const reading = reviews.isPending || (review === undefined && reviews.isFetching);
  if (reading || session.isPending || roster.isPending) {
    return frame(<LoadingState label="Cargando la clase" />);
  }
  const klass = session.data?.status === 200 ? session.data.data : undefined;
  const list = roster.data?.status === 200 ? roster.data.data : undefined;
  const unread = items === undefined || (review === undefined && reviews.isError);
  if (unread || klass === undefined || list === undefined) {
    return frame(
      <QueryFailure
        label="No pudimos cargar la clase."
        onRetry={() => {
          void reviews.refetch();
          void session.refetch();
          void roster.refetch();
        }}
      />,
    );
  }
  if (review === undefined) {
    return frame(
      <EmptyState icon="check" title="Esta asistencia ya está resuelta." variant="plain" />,
    );
  }

  const answer = async (choice: AnswerAttendanceReviewDtoAnswer) => {
    setAnswering(choice);
    setFailure(null);
    try {
      await api.answerAttendanceReview(review.reviewId, choice);
      await queryClient.invalidateQueries();
      navigation.goBack();
    } catch (error) {
      setFailure(answerRefusal(error));
      setAnswering(null);
    }
  };
  const consequences = consequencesOf(review.halfPaidMissingCentavos);
  const booked = Math.max(0, klass.capacity - Math.max(0, klass.availableSeats));
  const arrivals = list.bookings.filter((booking) => (booking.arrivedAt ?? null) !== null).length;

  return frame(
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      <EmphasisCard
        eyebrow={classMoment(klass.startsAt)}
        note={`${klass.trainerName} · ${klass.branch.name} · ${reservationsLabel({ bookedCount: booked, capacity: klass.capacity })}`}
        testID="attendance-review-hero"
        title={klass.classType.name}
      />
      <RowCard label={`Lo que marcó ${firstNameOf(klass.trainerName)}`}>
        {list.bookings.map((booking) => (
          <MarkRow booking={booking} fetcher={fetcher} key={booking.bookingId} />
        ))}
      </RowCard>
      {arrivals === 0 ? (
        <SoftNote icon="info" message="Recepción no registró ninguna llegada." />
      ) : null}
      <FailureNotice message={failure} />
      <SectionTitle>¿Asistió alguien a esta clase?</SectionTitle>
      <View style={styles.choices}>
        <PrimaryButton
          busy={answering === "someone_attended"}
          disabled={answering !== null}
          label="Sí, asistió alguien"
          onPress={() => void answer("someone_attended")}
        />
        <Text style={styles.consequence} variant="secundario">
          {consequences.someone}
        </Text>
        <OutlinedButton
          busy={answering === "nobody_attended"}
          disabled={answering !== null}
          label="No asistió nadie"
          onPress={() => void answer("nobody_attended")}
        />
        <Text style={styles.consequence} variant="secundario">
          {consequences.nobody}
        </Text>
      </View>
    </FootScrollView>,
  );
}

/** One booked Client with the Trainer's mark: «Asistió» filled, «Faltó» outlined. */
function MarkRow({
  booking,
  fetcher,
}: {
  booking: AdministratorRosterBookingDto;
  fetcher: typeof globalThis.fetch;
}) {
  const outcome = booking.attendanceOutcome;
  return (
    <PersonRow
      face={
        <ClientFace
          fetcher={fetcher}
          name={booking.clientName}
          photo={booking.clientPhoto}
          size={40}
        />
      }
      name={booking.clientName}
      testID={`attendance-review-mark-${booking.bookingId}`}
      trailing={
        outcome === null ? null : (
          <RowTag
            filled={outcome === "attended"}
            label={outcome === "attended" ? "Asistió" : "Faltó"}
          />
        )
      }
    />
  );
}

MarkRow.rowLine = personRowLine;

const styles = StyleSheet.create({
  choices: { gap: spacing.sm },
  consequence: { paddingHorizontal: spacing.sm, textAlign: "center" },
  screen: { paddingHorizontal: spacing.lg },
});
