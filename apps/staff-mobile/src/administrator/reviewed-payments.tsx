import {
  type DecidedPaymentDto,
  type DecidedPaymentPageDto,
  formatMoney,
  getListDecidedPaymentsQueryKey,
  listDecidedPayments,
} from "@pilates/api-contracts";
import {
  colors,
  LoadingState,
  PersonAvatar,
  QueryFailure,
  radii,
  spacing,
  StatePill,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { describeSale } from "./administrator-format";
import { decisionLine, groupByDecisionDay, paymentCount } from "./reviewed-payments-format";
import { RowCard } from "../ui/card-pieces";
import { PersonRow, personRowLine } from "../ui/person-row";

export const reviewedPaymentsKey = getListDecidedPaymentsQueryKey();

/** Follow-up 329: the decided payments, a page at a time («Ver más»). */
export function useReviewedPayments(fetcher: typeof globalThis.fetch, enabled: boolean) {
  return useInfiniteQuery({
    enabled,
    getNextPageParam: (last: DecidedPaymentPageDto) => last.nextCursor,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const response = await listDecidedPayments(
        pageParam === null ? undefined : { cursor: pageParam },
        undefined,
        fetcher,
      );
      if (response.status !== 200) throw new Error("Decided payments failed to load");
      return response.data;
    },
    queryKey: reviewedPaymentsKey,
    refetchOnMount: "always",
  });
}

export type ReviewedPayments = ReturnType<typeof useReviewedPayments>;

export const reviewedItems = (reviewed: ReviewedPayments): DecidedPaymentDto[] =>
  reviewed.data?.pages.flatMap((page) => page.items) ?? [];

/**
 * Follow-up 329 (option A, board `A-pestana-revisados`): «Revisados» under
 * Pagos' selector, by the day each was decided, each row naming who decided
 * it. A rejected or voided payment's disc is an outline and its amount is struck.
 */
export function ReviewedPaymentsList({
  now,
  onOpen,
  reviewed,
  selectedId,
}: {
  now: Date;
  onOpen: (paymentId: string) => void;
  reviewed: ReviewedPayments;
  selectedId: string | null;
}) {
  if (reviewed.isPending) return <LoadingState label="Cargando pagos revisados" />;
  if (reviewed.isError) {
    return (
      <QueryFailure
        label="No pudimos cargar los pagos revisados."
        onRetry={() => void reviewed.refetch()}
      />
    );
  }
  const payments = reviewedItems(reviewed);
  if (payments.length === 0) {
    return (
      <View style={styles.empty} testID="reviewed-payments-empty">
        <Text variant="secundario">Todavía no hay pagos revisados.</Text>
      </View>
    );
  }
  return (
    <>
      {groupByDecisionDay(payments, now).map((day) => (
        <RowCard key={day.heading} label={day.heading} labelEnd={paymentCount(day.payments.length)}>
          {day.payments.map((payment) => (
            <ReviewedRow
              key={payment.id}
              onPress={() => onOpen(payment.id)}
              payment={payment}
              selected={payment.id === selectedId}
            />
          ))}
        </RowCard>
      ))}
      {reviewed.hasNextPage ? (
        // E-D02b: a 48 pt capsule, not the kit's outlined button.
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: reviewed.isFetchingNextPage }}
          disabled={reviewed.isFetchingNextPage}
          onPress={() => void reviewed.fetchNextPage()}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
          testID="reviewed-payments-more"
        >
          {reviewed.isFetchingNextPage ? (
            <ActivityIndicator color={colors.text} size="small" />
          ) : (
            <Text variant="titulo-fila">Ver más</Text>
          )}
        </Pressable>
      ) : null}
    </>
  );
}

function ReviewedRow({
  onPress,
  payment,
  selected,
}: {
  onPress: () => void;
  payment: DecidedPaymentDto;
  selected: boolean;
}) {
  // A rejected payment, or one voided after its approval, kept no money.
  const rejected = payment.outcome !== "approved";
  // Follow-up 331 (board S3), E-D02d: a sale on hold carries its tag and an
  // outlined disc; a voided one says so in its line (one status per row);
  // only one that kept no money has its amount struck.
  const paused = payment.outcome === "approved" && payment.paused === true;
  // AFT-042: one state per payment; once her new receipt arrived it no longer
  // waits, and reads as it does in Por confirmar (E-D02e).
  const tag = !paused
    ? null
    : payment.regularizationPending === true
      ? "Nuevo comprobante"
      : "Esperando nuevo comprobante";
  const outlined = rejected || paused;
  const line = decisionLine(payment);
  const amount = formatMoney(payment.amountDueCentavos);
  return (
    <PersonRow
      accessibilityLabel={`${payment.clientName}, ${describeSale(payment)}, ${amount}. ${line}`}
      detail={describeSale(payment)}
      detailSecond={line}
      detailSecondIcon={paused ? "clock" : rejected ? "cross" : "check"}
      // Small decisions (E-D02b, E-D02bT): two lines, not «…»; the glyph keeps the first.
      detailSecondLines={2}
      detailSecondStrong
      face={
        <View style={outlined && !selected ? styles.rejectedFace : undefined}>
          <PersonAvatar
            name={payment.clientName}
            onEmphasis={outlined || selected}
            photoUri={null}
            size={outlined && !selected ? 37 : 40}
          />
        </View>
      }
      foot={
        // Tester BUG8: beside the amount the long tag squashed the name; under
        // the text it keeps the text column's width on phone and tablet.
        tag === null ? undefined : (
          <StatePill testID={`reviewed-payment-tag-${payment.id}`} tone="soft" wrap>
            {tag}
          </StatePill>
        )
      }
      name={payment.clientName}
      onPress={onPress}
      selected={selected}
      testID={`reviewed-payment-${payment.id}`}
      trailing={
        <View style={styles.trailing}>
          {/* Board A: a payment that kept no money has its amount struck (in
              full ink: text is never transparent, follow-up 285). */}
          <Text
            strike={rejected}
            testID={`reviewed-payment-amount-${payment.id}`}
            tone={selected ? "onDark" : "ink"}
            variant="valor"
          >
            {amount}
          </Text>
        </View>
      }
    />
  );
}

ReviewedRow.rowLine = personRowLine;

const styles = StyleSheet.create({
  more: {
    alignItems: "center",
    borderColor: colors.text,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 48,
  },
  pressed: { opacity: 0.7 },
  empty: { ...surfaces.card, paddingVertical: spacing.mdLg },
  // Board A: a rejected payment's disc is white with a 1.5 rosa 400 rule.
  trailing: { alignItems: "flex-end", gap: spacing.xs },
  rejectedFace: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: 20,
    borderWidth: 1.5,
  },
});
