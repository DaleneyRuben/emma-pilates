import {
  formatListDate,
  type AttendanceReviewDto,
  useListAttendanceReviews,
} from "@pilates/api-contracts";
import {
  EmptyState,
  FootScrollView,
  formatStartTime,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet } from "react-native";

import type { AttendanceReviewParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { PlainRow } from "../ui/plain-rows";
import { ReviewColumn } from "../ui/review-column";

type ReviewsNavigation = {
  goBack: () => void;
  navigate: (screen: "AttendanceReview", params: AttendanceReviewParams) => void;
};

/** «Mat Pilates · jue 26 nov · 18:00» (E-D41). */
export const reviewClassLine = (review: AttendanceReviewDto) =>
  `${review.classTypeName} · ${formatListDate(review.startsAt)} · ${formatStartTime(review.startsAt)}`;

/**
 * «Daniela Ortiz · marcó 2 · recepción 0»: a review is open only while the
 * front desk marked no arrival (staff usability scenario 6).
 */
const reviewMarksLine = (review: AttendanceReviewDto) =>
  `${review.trainerName} · marcó ${review.attendedClientNames.length} · recepción 0`;

/**
 * E-D41/D41T «Asistencia por revisar»: the classes whose Trainer marked
 * someone the front desk never saw arrive, newest first. Opened from Inicio,
 * Sueldos' notice or a notification; a row opens D41a.
 */
export function AttendanceReviewsScreen() {
  const navigation = useNavigation<ReviewsNavigation>();
  const fetcher = useStaffFetcher();
  const reviews = useListAttendanceReviews({ fetcher, query: { refetchOnMount: "always" } });

  const body = () => {
    if (reviews.isPending) return <LoadingState label="Cargando asistencias" />;
    if (reviews.isError || reviews.data.status !== 200) {
      return (
        <QueryFailure
          label="No pudimos cargar las asistencias."
          onRetry={() => void reviews.refetch()}
        />
      );
    }
    const open = reviews.data.data.items
      .filter((review) => review.answer === null)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    if (open.length === 0) {
      return <EmptyState icon="check" title="No hay asistencias por revisar." variant="plain" />;
    }
    return (
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        <RowCard>
          {open.map((review) => (
            <PlainRow
              accessibilityLabel={`${reviewClassLine(review)}, ${reviewMarksLine(review)}`}
              detail={reviewMarksLine(review)}
              key={review.reviewId}
              label={reviewClassLine(review)}
              onPress={() =>
                navigation.navigate("AttendanceReview", { sessionId: review.sessionId })
              }
              testID={`attendance-review-row-${review.reviewId}`}
            />
          ))}
        </RowCard>
      </FootScrollView>
    );
  };

  return (
    <Screen style={styles.screen}>
      <BackBar column onBack={() => navigation.goBack()} title="Asistencia por revisar" />
      <ReviewColumn>{body()}</ReviewColumn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});
