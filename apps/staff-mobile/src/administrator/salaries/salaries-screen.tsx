import {
  formatMoney,
  getListAttendanceReviewsQueryKey,
  type StaffPayRowDto,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  DetailPanel,
  EmphasisCard,
  FootScrollView,
  ListDetail,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  Text,
  useListDetail,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { AllClearCard } from "../../ui/all-clear-card";
import { BackBar } from "../../ui/back-bar";
import { totalCard, bodyScroll, RowCard } from "../../ui/card-pieces";
import { PersonRow, personRowLine } from "../../ui/person-row";
import { useIsTablet } from "../../ui/use-is-tablet";
import { ReviewColumn } from "../../ui/review-column";
import { PaySalaryScreen } from "./pay-salary-screen";
import { SalariesReviewNotice, useOpenAttendanceReviews } from "./salaries-review-notice";
import { salaryAmount, salarySubtitle } from "./salary-format";
import { staffPayQueryKey, useStaffPay } from "./use-staff-pay";

/** E-D34's toast after paying: «Pagaste Bs 700 a Gabriela», nothing more. */
export type SalaryPaidNotice = { title: string };

export type SalariesParams = { paid?: SalaryPaidNotice };

type SalariesNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "PaySalary", params: { statementId: string }): void;
    (screen: "AttendanceReviews"): void;
  };
  setParams: (params: SalariesParams) => void;
};

function SalaryRow({
  onPay,
  row,
  selected = false,
  today,
}: {
  onPay?: () => void;
  row: StaffPayRowDto;
  selected?: boolean;
  today: string;
}) {
  const name = row.statement.staffMemberName;
  const amount = formatMoney(salaryAmount(row));
  const subtitle = salarySubtitle(row, today);
  // AFT-027: which period, since one person can have several rows; and a
  // problem with her QR is worth hearing before paying (E-D31).
  const period = row.statement.periodLabel === undefined ? "" : `, ${row.statement.periodLabel}`;
  const warning =
    row.standing === "to_pay" && row.payoutQr === "flagged" ? ", QR con problema" : "";
  return (
    <PersonRow
      accessibilityLabel={`Pagar a ${name}, ${amount}${period}${warning}`}
      amount={amount}
      detail={subtitle.text}
      detailIcon={subtitle.icon}
      detailLines={2}
      detailStrong={subtitle.strong}
      name={name}
      onPress={onPay}
      selected={selected}
      testID={`salary-row-${row.statement.id}`}
    />
  );
}

SalaryRow.rowLine = personRowLine;

/**
 * E-D31 (owner, 2026-11-28): Sueldos del personal, the Administrator's only.
 * What is left to pay leads as the 600 block; the people to pay open their
 * payment (E-D32); «Más adelante» and «Pagado» are for reading.
 */
export function SalariesScreen({ route }: { route: { params?: SalariesParams } }) {
  const navigation = useNavigation<SalariesNavigation>();
  const pay = useStaffPay();
  const openReviews = useOpenAttendanceReviews();
  const queryKeys = [staffPayQueryKey(), getListAttendanceReviewsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const dismiss = () => navigation.setParams({ paid: undefined });
  const notice = useStickyNotice(route.params?.paid, dismiss);
  const header = <BackBar column onBack={() => navigation.goBack()} title="Sueldos" />;
  // Audit E1 (decision 7, D32T): on a tablet the chosen payment stands beside Sueldos.
  const tablet = useIsTablet();
  const toPayRows =
    pay.data?.status === 200 ? pay.data.data.rows.filter((row) => row.standing === "to_pay") : [];
  const panel = useListDetail(toPayRows.map((row) => row.statement.id));
  const split = tablet && panel.chosenId !== null;

  if (pay.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando sueldos" />
      </Screen>
    );
  }
  if (pay.isError || pay.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar los sueldos." onRetry={() => void pay.refetch()} />
      </Screen>
    );
  }

  const { rows, toPay } = pay.data.data;
  const today = boliviaCivilDate(new Date());
  const of = (standing: StaffPayRowDto["standing"]) =>
    rows.filter((row) => row.standing === standing);
  const later = of("later");
  const paid = of("paid");
  const open = (row: StaffPayRowDto) => () =>
    split
      ? panel.choose(row.statement.id)
      : navigation.navigate("PaySalary", { statementId: row.statement.id });

  const list = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
    >
      {openReviews.failed ? (
        <QueryFailure
          label="No pudimos cargar las asistencias."
          onRetry={openReviews.retry}
          variant="card"
        />
      ) : null}
      <SalariesReviewNotice
        count={openReviews.count}
        onOpen={() => navigation.navigate("AttendanceReviews")}
      />
      {toPay.count === 0 ? (
        <AllClearCard message="No hay sueldos por pagar" testID="salaries-all-clear" />
      ) : (
        <>
          <View
            accessibilityLabel={`Por pagar · ${toPay.count} · ${formatMoney(toPay.totalCentavos)}`}
            accessible
          >
            <EmphasisCard eyebrow={`Por pagar · ${toPay.count}`} style={totalCard}>
              <Text tone="onRose" variant="cifra-grande">
                {formatMoney(toPay.totalCentavos)}
              </Text>
            </EmphasisCard>
          </View>
          <RowCard>
            {of("to_pay").map((row) => (
              <SalaryRow
                key={row.statement.id}
                onPay={open(row)}
                row={row}
                selected={split && row.statement.id === panel.chosenId}
                today={today}
              />
            ))}
          </RowCard>
        </>
      )}
      {later.length === 0 ? null : (
        <RowCard heading="Más adelante" testID="salaries-later">
          {later.map((row) => (
            <SalaryRow key={row.statement.id} row={row} today={today} />
          ))}
        </RowCard>
      )}
      {paid.length === 0 ? null : (
        <RowCard heading="Pagado" testID="salaries-paid">
          {paid.map((row) => (
            <SalaryRow key={row.statement.id} row={row} today={today} />
          ))}
        </RowCard>
      )}
    </FootScrollView>
  );
  const toast = notice === null ? null : <BrandToast onClose={dismiss} title={notice.title} />;

  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <PaySalaryScreen
                key={panel.chosenId}
                route={{ params: { statementId: panel.chosenId } }}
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
        {toast}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>{list}</ReviewColumn>
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});
