import {
  getListPendingPaymentsQueryKey,
  useListPendingPayments,
  formatMoney,
} from "@pilates/api-contracts";
import {
  ClientFace,
  colors,
  DetailPanel,
  EmphasisCard,
  formatNotificationTime,
  Glyph,
  ListDetail,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  Text,
  useListDetail,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { ScrollView, StyleSheet, View } from "react-native";

import { describeSale } from "./administrator-format";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow } from "../ui/person-row";
import { useIsTablet } from "../ui/use-is-tablet";
import { ReviewPaymentScreen } from "./review-payment-screen";

export type PaymentsNotice =
  | "Pago confirmado"
  | "Pago rechazado"
  | `Plan siguiente programado desde el ${string}`
  | `Plan programado desde el ${string}`;

type PendingPaymentsNavigation = {
  goBack: () => void;
  navigate: (screen: "ReviewPayment", params: { paymentId: string }) => void;
};

/**
 * The payments to confirm, opened from the block on the Administrator's home
 * (E-D01); confirming one goes back to the home with its toast (E-D03).
 */
export function PendingPaymentsScreen() {
  const navigation = useNavigation<PendingPaymentsNavigation>();
  const fetcher = useStaffFetcher();
  const pending = useListPendingPayments({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const queryKeys = [getListPendingPaymentsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const header = <BackBar onBack={() => navigation.goBack()} title="Pagos pendientes" />;
  // Audit E1 (decision 7, D02T/D04T): on a tablet the chosen payment's review stands beside the list.
  const tablet = useIsTablet();
  const listed = pending.data?.status === 200 ? pending.data.data : [];
  const panel = useListDetail(listed.map((payment) => payment.id));
  const split = tablet && panel.chosenId !== null;

  if (pending.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando pagos" />
      </Screen>
    );
  }
  if (pending.isError || pending.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar los pagos pendientes."
          onRetry={() => void pending.refetch()}
        />
      </Screen>
    );
  }

  const payments = pending.data.data;
  const total = payments.reduce((sum, payment) => sum + payment.amountDueCentavos, 0);
  const now = new Date();

  const list = (
    <ScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
      testID="pending-payments-list"
    >
      {payments.length === 0 ? (
        // FIX-083 (Ronda 2 pick A): one small line, not half a screen.
        <View
          accessibilityLabel="Todo al día. No hay pagos por confirmar"
          accessible
          style={styles.allClear}
          testID="pending-payments-all-clear"
        >
          <Glyph color={colors.successText} name="check" size={22} strokeWidth={1.7} />
          <View style={styles.allClearText}>
            <Text variant="titulo-fila">Todo al día</Text>
            <Text variant="secundario">No hay pagos por confirmar</Text>
          </View>
        </View>
      ) : (
        <>
          {/* E-D01: the pending total is the screen's one 600 hero. */}
          <View
            accessibilityLabel={`Por confirmar · ${payments.length} · ${formatMoney(total)} en total`}
            accessible
            testID="pending-payments-total"
          >
            <EmphasisCard eyebrow={`Por confirmar · ${payments.length}`}>
              <View style={styles.totalLine}>
                <Text tone="onDark" variant="cifra-grande">
                  {formatMoney(total)}
                </Text>
                <Text tone="onDark" variant="compacto-600">
                  en total
                </Text>
              </View>
            </EmphasisCard>
          </View>
          {/* Audit E8 (decision 6, E-D02a): the list's title, its count at the end. */}
          <RowCard
            label="Por revisar"
            labelEnd={payments.length === 1 ? "1 pago" : `${payments.length} pagos`}
          >
            {payments.map((payment) => (
              <PersonRow
                accessibilityLabel={`Revisar pago de ${payment.clientName}`}
                amount={formatMoney(payment.amountDueCentavos)}
                // Audit E6 (E-D02a): the time takes a second line, never «…».
                detailLines={2}
                detail={`${describeSale(payment)} · ${formatNotificationTime(payment.submittedAt, now).toLowerCase()}`}
                face={
                  <ClientFace
                    fetcher={fetcher}
                    name={payment.clientName}
                    photo={payment.clientPhoto}
                    size={40}
                  />
                }
                key={payment.id}
                name={payment.clientName}
                onPress={() =>
                  split
                    ? panel.choose(payment.id)
                    : navigation.navigate("ReviewPayment", { paymentId: payment.id })
                }
                selected={split && payment.id === panel.chosenId}
                testID={`pending-payment-${payment.id}`}
              />
            ))}
          </RowCard>
        </>
      )}
    </ScrollView>
  );

  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <ReviewPaymentScreen
                key={panel.chosenId}
                route={{ params: { paymentId: panel.chosenId } }}
              />
            </DetailPanel>
          }
          list={
            <>
              {header}
              {list}
            </>
          }
        />
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      {list}
    </Screen>
  );
}

const styles = StyleSheet.create({
  allClear: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  allClearText: { flex: 1, gap: spacing.xxs },
  screen: { paddingHorizontal: spacing.lg },
  totalLine: { alignItems: "baseline", flexDirection: "row", flexWrap: "wrap", gap: spacing.smLg },
});
