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
  colors,
  EmphasisCard,
  ExceptionPill,
  FootScrollView,
  Glyph,
  type GlyphName,
  joinedCard,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
  Chevron,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { contactCountQueryKeys, useContactCount } from "../../coordinator/use-contact-count";
import { faultsParams } from "../../equipment-faults/equipment-faults-row";
import type { EquipmentFaultsParams } from "../../equipment-faults/equipment-faults-screen";
import { useOpenFaultsRead } from "../../equipment-faults/use-open-fault-count";
import { useImpersonation } from "../../impersonation/impersonation-context";
import { usePendingInvoices } from "../../invoices/invoices-screen";
import { useOwnRoleLabel } from "../../profile/staff-labels";
import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";
import { AllClearCard } from "../../ui/all-clear-card";
import { cashBranchesQueryKeys, useCashBranches } from "../../ui/branch-chips";
import { HomeFailure } from "../../ui/home-failure";
import { allClearPill, countFigure, HomeTile, unknownFigure } from "../../ui/home-tile";
import { totalCard, bodyScroll } from "../../ui/card-pieces";
import { RootHeader } from "../../ui/root-header";
import { useIsTablet } from "../../ui/use-is-tablet";
import type { PaymentsNotice } from "../pending-payments-screen";
import { staffPayQueryKey, useStaffPay } from "../salaries/use-staff-pay";
import { cashTile, useCashToday } from "./use-cash-today";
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

/** A tile's tag; none while its count is unknown. */
const counted = (count: number | undefined, label: string) =>
  count === undefined ? undefined : count > 0 ? label : allClearPill;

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
 * E-D01 (owner, 2026-11-28, «Mosaico»; redesign round 2): the
 * Administrator's home. The payments to confirm lead as the one 600 block;
 * Sueldos, Caja de hoy, Fallas de equipos, Pausas, Asistencia por
 * revisar and Días libres por aprobar are tiles, Para contactar and Facturas por subir rows.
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
        <LoadingState label="Cargando lo de hoy" />
        {toast}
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
        {toast}
      </Screen>
    );
  }

  const payments = pending.data.data;
  const total = payments.reduce((sum, payment) => sum + payment.amountDueCentavos, 0);
  const faultCount = faults?.count;
  const cashWords = cashTile(cash, tablet);
  const { attendanceCount, daysOffCount, firstDayOffId } = reviews;

  const hero =
    payments.length === 0 ? (
      // E-D02 in the new mould: one small card instead of the block.
      <AllClearCard
        message="No hay pagos por confirmar"
        onPress={() => navigation.navigate("PendingPayments")}
        testID="administrator-home-all-clear"
      />
    ) : (
      <Pressable
        accessibilityLabel={`Por confirmar · ${payments.length} · ${formatMoney(total)}`}
        accessibilityRole="button"
        onPress={() => navigation.navigate("PendingPayments")}
        style={({ pressed }) => pressed && styles.pressed}
        testID="administrator-home-to-confirm"
      >
        <EmphasisCard eyebrow={`Por confirmar · ${payments.length}`} style={totalCard}>
          <Text tone="onRose" variant="cifra-grande">
            {formatMoney(total)}
          </Text>
          {/* Redesign round 2 (E-D01): «Confirmar ›» bottom right. */}
          <View style={styles.review}>
            <Text tone="onRose" variant="boton-chico">
              Confirmar
            </Text>
            <Chevron size={16} strokeWidth={1.7} tone="onRose" />
          </View>
        </EmphasisCard>
      </Pressable>
    );
  const invoices = (
    <WaitingRow
      count={invoicesToUpload.count}
      icon="document"
      joined={tablet}
      label="Facturas por subir"
      onPress={() => navigation.navigate("Invoices")}
      pillTestID="pending-payments-invoices-pill"
      testID="pending-payments-invoices"
    />
  );
  const lists = (
    <View>
      <WaitingRow
        count={contacts.count}
        icon="message"
        // On a tablet it stands right under «Todo al día»: one line between the two (344u).
        joined={payments.length === 0}
        label="Para contactar"
        onPress={() => navigation.navigate("ContactList")}
        testID="administrator-home-contacts"
      />
      {tablet ? invoices : null}
    </View>
  );
  const tiles = (
    <View style={styles.tiles} testID="administrator-home-tiles">
      {failed ? <HomeFailure onRetry={branches.refetch} queryKeys={queryKeys} /> : null}
      <TileRow>
        <HomeTile
          figure={toPay === undefined ? unknownFigure : formatMoney(toPay.totalCentavos)}
          // Board E-D01 (audit E19): the bill, the padlock and the wrench.
          icon="money"
          label="Sueldos"
          onPress={() => navigation.navigate("Salaries")}
          pill={counted(toPay?.count, `${toPay?.count} por pagar`)}
          testID="administrator-home-salaries"
        />
        <HomeTile
          {...cashWords}
          icon="lock"
          label="Caja de hoy"
          onPress={() => navigation.navigate("CashClose")}
          testID="cash-close-entry"
        />
      </TileRow>
      <TileRow>
        <HomeTile
          figure={countFigure(faultCount)}
          icon="tool"
          label="Fallas de equipos"
          onPress={() =>
            navigation.navigate("EquipmentFaults", faultsParams(faults?.busiestBranchId))
          }
          pill={counted(faultCount, "Abiertas")}
          testID="pending-payments-equipment-faults"
        />
        <HomeTile
          figure={countFigure(freezeCount)}
          icon="circlePause"
          label="Pausas"
          onPress={() => navigation.navigate("Freezes")}
          pill={counted(freezeCount, "Por revisar")}
          testID="pending-payments-freezes"
        />
      </TileRow>
      {/* Redesign round 2 (E-D01): the count alone while something waits, «Al día» when not. */}
      <TileRow>
        <HomeTile
          figure={countFigure(attendanceCount)}
          // The board draws a clipboard with a check, which core has no glyph for.
          icon="clipboardCheck"
          label="Asistencia por revisar"
          onPress={() => navigation.navigate("AttendanceReviews")}
          pill={attendanceCount === 0 ? allClearPill : undefined}
          testID="administrator-home-attendance"
        />
        <HomeTile
          figure={countFigure(daysOffCount)}
          // E-D01: the calendar with a cross.
          icon="calendarX"
          label="Días libres por aprobar"
          onPress={() => {
            if (firstDayOffId !== undefined) {
              navigation.navigate("DaysOffRequest", { dayOffId: firstDayOffId });
            }
          }}
          pill={daysOffCount === 0 ? allClearPill : undefined}
          testID="administrator-home-days-off"
        />
      </TileRow>
    </View>
  );

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView
        contentContainerStyle={bodyScroll.content}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
      >
        {tablet ? (
          // E-D01T: the payments and Facturas on the left, the six tiles on the right.
          <View style={styles.columns}>
            <View style={styles.column} testID="administrator-home-lead">
              {hero}
              {lists}
            </View>
            <View style={styles.column}>{tiles}</View>
          </View>
        ) : (
          <>
            {hero}
            {lists}
            {tiles}
            {invoices}
          </>
        )}
      </FootScrollView>
      {toast}
    </Screen>
  );
}

/** E-D01: a row that opens a list, its count beside the chevron or «Al día». */
function WaitingRow({
  count,
  icon,
  joined,
  label,
  onPress,
  pillTestID,
  testID,
}: {
  /** Undefined until it is known: the row alone, with no pill. */
  count: number | undefined;
  icon: GlyphName;
  /** Right under another block between lines: one line between the two (344u). */
  joined: boolean;
  label: string;
  onPress: () => void;
  pillTestID?: string;
  testID: string;
}) {
  const value = count === undefined ? undefined : count > 0 ? String(count) : allClearPill;
  return (
    <Pressable
      accessibilityLabel={value === undefined ? label : `${label}, ${value}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, joined && joinedCard(), pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.disc}>
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      <Text style={styles.rowLabel} variant="titulo-fila">
        {label}
      </Text>
      {value === undefined ? null : (
        <ExceptionPill style={styles.rowPill} testID={pillTestID}>
          {value}
        </ExceptionPill>
      )}
      <Chevron flush size={16} strokeWidth={1.5} tone="quiet" />
    </Pressable>
  );
}

function TileRow({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  column: { flex: 1, gap: spacing.smLg, minWidth: 0 },
  // E-D01T: 24 between the two columns.
  columns: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xl },
  grid: { flexDirection: "row", gap: spacing.smLg },
  pressed: { opacity: 0.85 },
  row: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
  },
  rowLabel: { flex: 1 },
  review: {
    alignItems: "center",
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: spacing.xxs,
    minHeight: 44,
  },
  rowPill: { alignSelf: "center" },
  screen: { paddingHorizontal: spacing.lg },
  tiles: { gap: spacing.smLg },
});
