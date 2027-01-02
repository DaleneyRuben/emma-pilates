import {
  formatMoney,
  getGetTodayCashCloseQueryKey,
  getListEquipmentIssuesQueryKey,
  getListPendingPaymentsQueryKey,
  getListRequestedFreezesQueryKey,
  getListStaffInvoicesQueryKey,
  useListPendingPayments,
  useListRequestedFreezes,
} from "@pilates/api-contracts";
import {
  BrandToast,
  FootScrollView,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ComponentProps, ReactElement } from "react";
import { StyleSheet, View } from "react-native";

import { contactCountQueryKeys, useContactCount } from "../../coordinator/use-contact-count";
import { faultsParams } from "../../equipment-faults/equipment-faults-row";
import type { EquipmentFaultsParams } from "../../equipment-faults/equipment-faults-screen";
import { useOpenFaultsRead } from "../../equipment-faults/use-open-fault-count";
import { useImpersonation } from "../../impersonation/impersonation-context";
import { usePendingInvoices } from "../../invoices/invoices-screen";
import { useOwnRoleLabel } from "../../profile/staff-labels";
import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";
import { cashBranchesQueryKeys, useCashBranches } from "../../ui/branch-chips";
import { HomeFailure } from "../../ui/home-failure";
import { allClearPill } from "../../ui/home-tile";
import { bodyScroll } from "../../ui/card-pieces";
import { RootHeader } from "../../ui/root-header";
import { useIsTablet } from "../../ui/use-is-tablet";
import type { PaymentsNotice } from "../pending-payments-screen";
import { staffPayQueryKey, useStaffPay } from "../salaries/use-staff-pay";
import { BoneBox, type BoxState, HomeBox } from "./home-box";
import { BoneHero, HomeHero } from "./home-hero";
import { cashBox, useCashToday } from "./use-cash-today";
import { pendingReviewKeys, usePendingReviews } from "./use-pending-reviews";

type HomeNavigation = {
  navigate: {
    (screen: "EquipmentFaults", params: EquipmentFaultsParams): void;
    (screen: "DaysOffRequest", params: { dayOffId: string }): void;
    (
      screen:
        | "AttendanceReviews"
        | "CashClose"
        | "ContactList"
        | "Freezes"
        | "Invoices"
        | "PendingPayments"
        | "Salaries",
    ): void;
  };
  setParams: (params: { notice?: PaymentsNotice }) => void;
};

/** What a box says of its count: how many wait, «Al día» or that it is unknown. */
const counted = (count: number | undefined, sub: string, figure = String(count)): BoxState =>
  count === undefined
    ? { kind: "unknown" }
    : count > 0
      ? { figure, kind: "waiting", sub }
      : { kind: "calm", words: allClearPill };

/**
 * E-D01b, E-D01c: a single decision lands here only once the queue is empty,
 * so its notice names the last payment; the later-plan notices stay (E-D03).
 */
const homeNotice = (notice: string) =>
  notice === "Pago confirmado"
    ? "Confirmaste el último pago"
    : notice === "Pago rechazado"
      ? "Rechazaste el último pago"
      : notice;

/**
 * The Administrator's home (E-D01; 8D, owner, 2026-12-24): the payments to
 * confirm lead; under them eight boxes in an order that never changes. What
 * waits carries its figure, what is up to date is low. A tablet puts the
 * payments across and the boxes four in a row.
 * «Cancelar una clase» lives in Horario only.
 */
export function AdministratorHomeScreen({
  route,
}: {
  route: { params?: { notice?: PaymentsNotice } };
}) {
  const navigation = useNavigation<HomeNavigation>();
  const fetcher = useStaffFetcher();
  // FIX-081: «Administradora» or «Administrador».
  const roleLabel = useOwnRoleLabel();
  const pending = useListPendingPayments({ fetcher, query: { refetchOnMount: "always" } });
  const freezes = useListRequestedFreezes({ fetcher });
  const freezeCount = freezes.data?.status === 200 ? freezes.data.data.length : undefined;
  const { faults, failed: faultsFailed } = useOpenFaultsRead();
  const invoicesToUpload = usePendingInvoices();
  const contacts = useContactCount();
  const staffPay = useStaffPay();
  const toPay = staffPay.data?.status === 200 ? staffPay.data.data.toPay : undefined;
  const { cash, failed: cashFailed } = useCashToday();
  const branches = useCashBranches();
  const tablet = useIsTablet();
  const reviews = usePendingReviews();
  const failed =
    faultsFailed ||
    invoicesToUpload.failed ||
    contacts.failed ||
    cashFailed ||
    reviews.failed ||
    readFailed(freezes) ||
    readFailed(staffPay);
  const queryKeys = [
    ...pendingReviewKeys,
    ...contactCountQueryKeys(),
    getListPendingPaymentsQueryKey(),
    getListRequestedFreezesQueryKey(),
    getListStaffInvoicesQueryKey(),
    getListEquipmentIssuesQueryKey(),
    getGetTodayCashCloseQueryKey(),
    staffPayQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh([...queryKeys, ...cashBranchesQueryKeys()]);
  // E-D03: confirming or rejecting a payment comes back here with its toast.
  const clearPaymentsNotice = () => navigation.setParams({ notice: undefined });
  const paymentsNotice = useStickyNotice(route.params?.notice, clearPaymentsNotice);
  // FUT-001: «Salir» or the expiry of an Impersonation lands here with its line.
  const impersonation = useImpersonation();
  const impersonationNotice = useStickyNotice(
    impersonation.notice ?? undefined,
    impersonation.clearNotice,
  );
  const notice = paymentsNotice ?? impersonationNotice;
  const toast =
    notice === null ? null : (
      <BrandToast
        onClose={paymentsNotice !== null ? clearPaymentsNotice : impersonation.clearNotice}
        title={homeNotice(notice)}
      />
    );
  const header = <RootHeader bell eyebrow={roleLabel} title="Inicio" />;

  if (pending.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando lo de hoy">
          <BoneHero />
          <BoxGrid tablet={tablet}>
            {Array.from({ length: 8 }, (_, index) => (
              <BoneBox key={index} />
            ))}
          </BoxGrid>
        </LoadingState>
        {toast}
      </Screen>
    );
  }
  // With no connection the payments already read stay under the strip (E-D01l).
  if (readFailed(pending) || pending.data?.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar los pagos pendientes."
          onRetry={() => void pending.refetch()}
        />
        {toast}
      </Screen>
    );
  }

  const payments = pending.data.data;
  const total = payments.reduce((sum, payment) => sum + payment.amountDueCentavos, 0);
  const boxes: ComponentProps<typeof HomeBox>[] = [
    {
      icon: "money",
      label: "Sueldos",
      onPress: () => navigation.navigate("Salaries"),
      state: counted(
        toPay?.count,
        `${toPay?.count} por pagar`,
        formatMoney(toPay?.totalCentavos ?? 0),
      ),
      testID: "administrator-home-salaries",
    },
    {
      icon: "coins",
      label: "Caja de hoy",
      onPress: () => navigation.navigate("CashClose"),
      state: cashBox(cash, tablet),
      testID: "cash-close-entry",
    },
    {
      icon: "tool",
      label: "Fallas",
      onPress: () => navigation.navigate("EquipmentFaults", faultsParams(faults?.busiestBranchId)),
      state: counted(faults?.count, "Abiertas"),
      testID: "pending-payments-equipment-faults",
    },
    {
      icon: "circlePause",
      label: "Pausas",
      onPress: () => navigation.navigate("Freezes"),
      state: counted(freezeCount, "Por revisar"),
      testID: "pending-payments-freezes",
    },
    {
      icon: "clipboardCheck",
      label: "Asistencia",
      onPress: () => navigation.navigate("AttendanceReviews"),
      state: counted(reviews.attendanceCount, "Por revisar"),
      testID: "administrator-home-attendance",
    },
    {
      icon: "calendarX",
      label: "Días libres",
      // There is no list of requests: the first pending one opens.
      onPress: () => {
        if (reviews.firstDayOffId !== undefined) {
          navigation.navigate("DaysOffRequest", { dayOffId: reviews.firstDayOffId });
        }
      },
      state: counted(reviews.daysOffCount, "Por aprobar"),
      testID: "administrator-home-days-off",
    },
    {
      icon: "people",
      label: "Clientas",
      onPress: () => navigation.navigate("ContactList"),
      state: counted(contacts.count, "Para contactar"),
      testID: "administrator-home-contacts",
    },
    {
      icon: "document",
      label: "Facturas",
      onPress: () => navigation.navigate("Invoices"),
      state: counted(invoicesToUpload.count, "Por subir"),
      testID: "pending-payments-invoices",
    },
  ];
  const allCalm =
    payments.length === 0 && !failed && boxes.every(({ state }) => state.kind === "calm");

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView
        contentContainerStyle={bodyScroll.content}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
      >
        <HomeHero
          allCalm={allCalm}
          payments={{
            count: payments.length,
            onPress: () => navigation.navigate("PendingPayments"),
            total,
          }}
        />
        {failed ? (
          <View style={tablet && styles.failureTablet}>
            <HomeFailure onRetry={branches.refetch} queryKeys={queryKeys} />
          </View>
        ) : null}
        <BoxGrid tablet={tablet}>
          {boxes.map((box) => (
            <HomeBox {...box} allCalm={allCalm} key={box.testID} />
          ))}
        </BoxGrid>
      </FootScrollView>
      {toast}
    </Screen>
  );
}

/** Two boxes in a row, four on a tablet, always in the same order. */
function BoxGrid({ children, tablet }: { children: ReactElement[]; tablet: boolean }) {
  const inRow = tablet ? 4 : 2;
  const rows = Array.from({ length: Math.ceil(children.length / inRow) }, (_, index) =>
    children.slice(index * inRow, (index + 1) * inRow),
  );
  return (
    <View style={tablet ? styles.gridTablet : styles.grid} testID="administrator-home-boxes">
      {rows.map((row, index) => (
        <View
          key={index}
          style={[styles.row, tablet && styles.gridTablet]}
          testID="administrator-home-row"
        >
          {/* STB-006: the box's own sides never count in its share of the row. */}
          {row.map((box) => (
            <View key={box.key} style={styles.cell} testID="administrator-home-cell">
              {box}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1, minWidth: 0 },
  // The board's button is as wide as a phone's.
  failureTablet: { alignSelf: "center", maxWidth: 358, width: "100%" },
  grid: { gap: spacing.sm },
  gridTablet: { gap: spacing.md },
  row: { flexDirection: "row", gap: spacing.sm },
  screen: { paddingHorizontal: spacing.lg },
});
