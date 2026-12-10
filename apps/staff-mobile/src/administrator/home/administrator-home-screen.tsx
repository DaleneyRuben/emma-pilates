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
import { Pressable, StyleSheet, View } from "react-native";

import { faultsParams } from "../../equipment-faults/equipment-faults-row";
import type { EquipmentFaultsParams } from "../../equipment-faults/equipment-faults-screen";
import { useOpenFaults } from "../../equipment-faults/use-open-fault-count";
import { useImpersonation } from "../../impersonation/impersonation-context";
import { usePendingInvoiceCount } from "../../invoices/invoices-screen";
import { useOwnRoleLabel } from "../../profile/staff-labels";
import { useStaffFetcher } from "../../staff-fetcher";
import { AllClearCard } from "../../ui/all-clear-card";
import { allClearPill, HomeTile } from "../../ui/home-tile";
import { bodyScroll } from "../../ui/card-pieces";
import { RootHeader } from "../../ui/root-header";
import type { PaymentsNotice } from "../pending-payments-screen";
import { staffPayQueryKey, useStaffPay } from "../salaries/use-staff-pay";
import { useCashToday } from "./use-cash-today";

type HomeNavigation = {
  navigate: {
    (screen: "EquipmentFaults", params: EquipmentFaultsParams): void;
    (screen: "CashClose" | "Freezes" | "Invoices" | "PendingPayments" | "Salaries"): void;
  };
  setParams: (params: { notice?: PaymentsNotice }) => void;
};

const counted = (count: number, label: string) => (count > 0 ? label : allClearPill);

/**
 * E-D01 (owner, 2026-11-28, «Mosaico»): the Administrator's home. The
 * payments to confirm lead as the one 600 block; Sueldos, Caja de hoy,
 * Fallas de equipos and Congelamientos are tiles, Facturas por subir a row.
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
  const freezeCount = freezes.data?.status === 200 ? freezes.data.data.length : 0;
  const faults = useOpenFaults();
  const invoiceCount = usePendingInvoiceCount();
  const staffPay = useStaffPay();
  const toPay = staffPay.data?.status === 200 ? staffPay.data.data.toPay : undefined;
  const cash = useCashToday();
  const queryKeys = [
    getListPendingPaymentsQueryKey(),
    getListRequestedFreezesQueryKey(),
    getListStaffInvoicesQueryKey(),
    getListEquipmentIssuesQueryKey(),
    getGetTodayCashCloseQueryKey(),
    staffPayQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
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
        title={notice}
      />
    );
  const header = <RootHeader bell eyebrow={roleLabel} label="Hoy" title="Hoy" />;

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
  const faultCount = faults?.count ?? 0;

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView
        contentContainerStyle={bodyScroll.content}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
      >
        {payments.length === 0 ? (
          // E-D02 in the new mould: one small card instead of the block.
          <AllClearCard
            message="No hay pagos por confirmar"
            onPress={() => navigation.navigate("PendingPayments")}
            testID="administrator-home-all-clear"
          />
        ) : (
          <Pressable
            accessibilityLabel={`Por confirmar · ${payments.length} · ${formatMoney(total)} en total`}
            accessibilityRole="button"
            onPress={() => navigation.navigate("PendingPayments")}
            style={({ pressed }) => pressed && styles.pressed}
            testID="administrator-home-to-confirm"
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
              {/* E47 (redesign E-D01): the way in says itself, «Revisar ›» bottom right. */}
              <View style={styles.review}>
                <Text tone="onDark" variant="boton-chico">
                  Revisar
                </Text>
                <Chevron size={16} strokeWidth={1.7} tone="onDark" />
              </View>
            </EmphasisCard>
          </Pressable>
        )}
        <View style={styles.grid}>
          <HomeTile
            figure={formatMoney(toPay?.totalCentavos ?? 0)}
            // Board E-D01 (audit E19): the bill, the padlock and the wrench.
            icon="money"
            label="Sueldos"
            onPress={() => navigation.navigate("Salaries")}
            pill={counted(toPay?.count ?? 0, `${toPay?.count ?? 0} por pagar`)}
            testID="administrator-home-salaries"
          />
          <HomeTile
            figure={formatMoney(cash?.expectedCentavos ?? 0)}
            icon="lock"
            label="Caja de hoy"
            onPress={() => navigation.navigate("CashClose")}
            pill={cash?.open === true ? "Sin cerrar" : allClearPill}
            testID="cash-close-entry"
          />
        </View>
        <View style={styles.grid}>
          <HomeTile
            figure={String(faultCount)}
            icon="tool"
            label="Fallas de equipos"
            onPress={() =>
              navigation.navigate("EquipmentFaults", faultsParams(faults?.busiestBranchId))
            }
            pill={counted(faultCount, "Abiertas")}
            testID="pending-payments-equipment-faults"
          />
          <HomeTile
            figure={String(freezeCount)}
            icon="snowflake"
            label="Congelamientos"
            onPress={() => navigation.navigate("Freezes")}
            pill={counted(freezeCount, "Por revisar")}
            testID="pending-payments-freezes"
          />
        </View>
        <Pressable
          accessibilityLabel={`Facturas por subir, ${invoiceCount > 0 ? invoiceCount : allClearPill}`}
          accessibilityRole="button"
          onPress={() => navigation.navigate("Invoices")}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          testID="pending-payments-invoices"
        >
          <View style={styles.disc}>
            <Glyph color={colors.text} name="document" size={20} strokeWidth={1.7} />
          </View>
          <Text style={styles.rowLabel} variant="titulo-fila">
            Facturas por subir
          </Text>
          {/* E-D01: the count centred on the row, beside its chevron. */}
          <ExceptionPill style={styles.rowPill} testID="pending-payments-invoices-pill">
            {invoiceCount > 0 ? String(invoiceCount) : allClearPill}
          </ExceptionPill>
          <Chevron size={16} strokeWidth={1.5} tone="quiet" />
        </Pressable>
      </FootScrollView>
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.hairline,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  grid: { flexDirection: "row", gap: spacing.smLg },
  pressed: { opacity: 0.85 },
  row: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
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
  totalLine: { alignItems: "baseline", flexDirection: "row", flexWrap: "wrap", gap: spacing.smLg },
});
