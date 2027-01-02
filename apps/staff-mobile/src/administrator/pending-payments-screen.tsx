import {
  getListPendingPaymentsQueryKey,
  useListPendingPayments,
  formatMoney,
} from "@pilates/api-contracts";
import {
  BrandToast,
  ClientFace,
  colors,
  DetailPanel,
  EmphasisCard,
  FootScrollView,
  formatNotificationTime,
  Glyph,
  ListDetail,
  LoadingState,
  PrimaryButton,
  QueryFailure,
  Screen,
  SegmentedTabs,
  spacing,
  StatePill,
  surfaces,
  Text,
  useListDetail,
  usePullToRefresh,
  useRefetchOnFocus,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { describeSale } from "./administrator-format";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow } from "../ui/person-row";
import { useIsTablet } from "../ui/use-is-tablet";
import { ReviewColumn } from "../ui/review-column";
import { ReviewPaymentScreen } from "./review-payment-screen";
import {
  reviewedItems,
  reviewedPaymentsKey,
  ReviewedPaymentsList,
  useReviewedPayments,
} from "./reviewed-payments";

type PaymentsTab = "pending" | "reviewed";

const paymentTabs = [
  { key: "pending", label: "Por revisar", testID: "payments-tab-pending" },
  { key: "reviewed", label: "Revisados", testID: "payments-tab-reviewed" },
] as const;

export type PaymentsNotice =
  | "Pago confirmado"
  | "Esperando nuevo comprobante"
  | "Pago rechazado"
  | `Próximo plan programado desde el ${string}`
  | `Plan programado desde el ${string}`;

type PendingPaymentsNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "ReviewPayment", params: { paymentId: string; queue: true }): void;
    (screen: "Payments"): void;
  };
};

const briefMilliseconds = 4000;

/**
 * The payments to confirm, opened from the block on the Administrator's home
 * (E-D01). Follow-up 329: «Pagos», with «Por revisar | Revisados» under the
 * total (decision 5.3); «Revisados» lists the decided ones and who decided
 * each. A row opens Revisar pago's queue; its end comes back here with
 * `done` (E-D39a): a brief notice, «Todo al día» and «Listo» to Inicio.
 */
export function PendingPaymentsScreen({ route }: { route?: { params?: { done?: string } } }) {
  const navigation = useNavigation<PendingPaymentsNavigation>();
  // E-D39a: the queue ended here, from a phone's review or the tablet's panel.
  const doneParam = route?.params?.done;
  const [seenDone, setSeenDone] = useState(doneParam);
  const [ended, setEnded] = useState(doneParam !== undefined);
  const [brief, setBrief] = useState(doneParam);
  if (doneParam !== seenDone) {
    setSeenDone(doneParam);
    if (doneParam !== undefined) {
      setEnded(true);
      setBrief(doneParam);
    }
  }
  const toast = useTransientNotice(brief, briefMilliseconds, () => setBrief(undefined));
  const [revision, setRevision] = useState(0);
  const fetcher = useStaffFetcher();
  const pending = useListPendingPayments({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const [tab, setTab] = useState<PaymentsTab>("pending");
  const reviewed = useReviewedPayments(fetcher, tab === "reviewed");
  const queryKeys =
    tab === "reviewed"
      ? [getListPendingPaymentsQueryKey(), reviewedPaymentsKey]
      : [getListPendingPaymentsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const header = <BackBar column onBack={() => navigation.goBack()} title="Pagos" />;
  // Audit E1 (decision 7, D02T/D04T): on a tablet the chosen payment's review stands beside the list.
  const tablet = useIsTablet();
  const listed = pending.data?.status === 200 ? pending.data.data : [];
  const panel = useListDetail(
    tab === "reviewed"
      ? reviewedItems(reviewed).map((payment) => payment.id)
      : listed.map((payment) => payment.id),
    tab,
  );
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
  const open = (paymentId: string) => {
    if (!split) return navigation.navigate("ReviewPayment", { paymentId, queue: true });
    panel.choose(paymentId);
    setRevision((current) => current + 1);
  };
  const selector = (
    <SegmentedTabs
      accessibilityLabel="Pagos"
      onSelect={setTab}
      options={paymentTabs}
      selected={tab}
      testID="payments-tabs"
    />
  );

  const list = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
      testID="pending-payments-list"
    >
      {payments.length === 0 ? (
        <>
          {/* E-D02 (FIX-083): one small line, not half a screen. */}
          <View
            accessibilityLabel="Todo al día"
            accessible
            accessibilityRole="text"
            style={styles.allClear}
            testID="pending-payments-all-clear"
          >
            <Glyph color={colors.successText} name="check" size={22} strokeWidth={1.7} />
            {/* Tester iPad 3b, E-D39a: the glyph is the check; no second ✓. */}
            <Text style={styles.allClearText} variant="titulo-fila">
              Todo al día
            </Text>
          </View>
          {ended ? (
            <PrimaryButton
              label="Listo"
              onPress={() => navigation.navigate("Payments")}
              testID="pending-payments-done"
            />
          ) : null}
        </>
      ) : (
        // E-D02a: the pending total is the screen's one 600 hero.
        <View
          accessibilityLabel={`Por revisar · ${payments.length} · ${formatMoney(total)}`}
          accessible
          testID="pending-payments-total"
        >
          <EmphasisCard eyebrow={`Por revisar · ${payments.length}`}>
            <Text tone="onRose" variant="cifra-grande">
              {formatMoney(total)}
            </Text>
          </EmphasisCard>
        </View>
      )}
      {selector}
      {tab === "reviewed" ? (
        <ReviewedPaymentsList
          now={now}
          onOpen={open}
          reviewed={reviewed}
          selectedId={split ? panel.chosenId : null}
        />
      ) : payments.length === 0 ? null : (
        // E-D02a: the rows straight under the selector, no title or count.
        <RowCard>
          {payments.map((payment) => (
            <PersonRow
              // A screen reader hears the plan, the time and the amount the row shows.
              accessibilityLabel={[
                `Revisar pago de ${payment.clientName}`,
                describeSale(payment),
                formatNotificationTime(payment.submittedAt, now, { short: true }),
                formatMoney(payment.amountDueCentavos),
                payment.regularization === true ? "Nuevo comprobante" : undefined,
              ]
                .filter(Boolean)
                .join(", ")}
              amount={formatMoney(payment.amountDueCentavos)}
              // §4 and S10 (E-D02a): «hace 34 min», whole on a narrow phone too (CRU-007).
              detailLines={3}
              detail={`${describeSale(payment)} · ${formatNotificationTime(payment.submittedAt, now, { short: true })}`}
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
              onPress={() => open(payment.id)}
              selected={split && payment.id === panel.chosenId}
              testID={`pending-payment-${payment.id}`}
              foot={
                // Follow-up 331 S4, E-D02e: a new receipt for an observed sale; beside
                // the amount the tag cut the plan and the time (audit 2-32).
                payment.regularization === true ? (
                  <StatePill testID={`pending-payment-tag-${payment.id}`} tone="soft">
                    Nuevo comprobante
                  </StatePill>
                ) : undefined
              }
            />
          ))}
        </RowCard>
      )}
    </FootScrollView>
  );

  const toastView =
    toast === undefined || toast === null ? null : <BrandToast brief title={toast} />;
  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <ReviewPaymentScreen
                onQueueEnd={(title) => {
                  panel.close();
                  setEnded(true);
                  setBrief(title);
                }}
                onQueueMove={panel.choose}
                revision={revision}
                route={{ params: { paymentId: panel.chosenId, queue: true } }}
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
        {toastView}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>{list}</ReviewColumn>
      {toastView}
    </Screen>
  );
}

const styles = StyleSheet.create({
  allClear: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.mdLg,
  },
  allClearText: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
});
