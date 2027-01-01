import { approvePayStatement, formatMoney, type StaffPayRowDto } from "@pilates/api-contracts";
import {
  NoticeRow,
  boliviaCivilDate,
  DetailPanel,
  FootScrollView,
  StateScreen,
  illustrations,
  ListDetail,
  LoadingState,
  PrimaryButton,
  QueryFailure,
  ReceiptUploadingRow,
  Screen,
  ScreenHeader,
  spacing,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../../staff-fetcher";
import { bodyScroll, RowCard } from "../../ui/card-pieces";
import { useIsTablet } from "../../ui/use-is-tablet";
import { PaySalaryChanges, PaySalaryHero } from "./pay-salary-hero";
import { ChangeRow, LinkRow, ValueLinkRow } from "./pay-salary-rows";
import type { SalariesParams } from "./salaries-screen";
import { firstName, paidOnLabel, payEyebrow, salaryLinesRow } from "./salary-format";
import { approvalRefusal } from "./salary-refusals";
import { SalaryLinesScreen } from "./salary-lines-screen";
import { SalaryPayoutQrScreen } from "./salary-payout-qr-screen";
import { AmountSheet, PaidOnSheet } from "./salary-sheets";
import { staffPayQueryKey, useStaffPay } from "./use-staff-pay";
import { useSalaryDraft } from "./salary-draft";
import { useSalaryReceipt } from "./use-salary-receipt";
import { usePreviousScreenLabel } from "../../ui/previous-screen-label";
import { ReviewColumn, useColumnWidth } from "../../ui/review-column";

/** `side`: on a tablet, the lines or the QR open beside Pagar sueldo (D35T, D36T). */
type PaySalarySide = "lines" | "qr";
export type PaySalaryParams = { statementId: string; side?: PaySalarySide };

type PaySalaryNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "SalaryLines", params: { statementId: string }): void;
    (screen: "SalaryPayoutQr", params: { staffMemberId: string; name: string }): void;
    (screen: "PaySalary", params: PaySalaryParams): void;
  };
  popTo: (screen: "Salaries", params: SalariesParams, options: { merge: boolean }) => void;
};

const problemCode = (body: unknown): string | null => {
  const code = (body as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : null;
};

const qrValue: Record<StaffPayRowDto["payoutQr"], string> = {
  available: "Ver",
  flagged: "Con problema",
  none: "Sin subir",
};

/**
 * E-D32/E-D33 (owner, 2026-11-28): one salary to pay, the same for every
 * role. The amount and the day can change; the receipt is required (finding
 * 112), and paying tells the person paid (`salary_paid`).
 */
function PayRow({ initialSide, row }: { initialSide?: PaySalarySide; row: StaffPayRowDto }) {
  const navigation = useNavigation<PaySalaryNavigation>();
  const columnWidth = useColumnWidth();
  // Audit SD-01 (E-D35T, E-D36T): on a tablet the lines and the QR stand
  // beside Pagar sueldo; from Sueldos' panel it first becomes the list column.
  const tablet = useIsTablet();
  const inPanel = useInDetailPanel();
  const [side, setSide] = useState<PaySalarySide | null>(initialSide ?? null);
  const backLabel = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const today = boliviaCivilDate(new Date());
  const statement = row.statement;
  const name = statement.staffMemberName;
  const [draft, changeDraft] = useSalaryDraft(statement.id, {
    amount: null,
    paidOn: today,
    receiptAssetId: null,
  });
  const { paidOn, receiptAssetId } = draft;
  const amount = draft.amount ?? statement.totalCentavos;
  const [sheet, setSheet] = useState<"amount" | "date" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // V03-04: the total she saw, once the salary changed under her.
  const [totalBefore, setTotalBefore] = useState<number | null>(null);
  const receipt = useSalaryReceipt((assetId) => changeDraft({ receiptAssetId: assetId }));
  const linesRow = salaryLinesRow(row);

  const pay = async () => {
    if (receiptAssetId === null) return;
    setSubmitting(true);
    setFailure(null);
    setTotalBefore(null);
    try {
      const response = await approvePayStatement(
        statement.id,
        {
          receiptImageAssetId: receiptAssetId,
          ...(amount === statement.totalCentavos
            ? { expectedTotalCentavos: amount }
            : { amountCentavos: amount }),
          ...(paidOn === today ? {} : { paidOn }),
        },
        undefined,
        fetcher,
      );
      if (response.status !== 200) {
        const code = problemCode(response.data);
        if (code === "pay_statement_total_changed") {
          await queryClient.invalidateQueries({ queryKey: staffPayQueryKey() });
          setTotalBefore(amount);
        } else {
          setFailure(approvalRefusal(code, name, row.role));
          // Nothing is left to pay: the list no longer has it, and says so.
          if (code === "pay_statement_not_found") {
            await queryClient.invalidateQueries({ queryKey: staffPayQueryKey() });
          }
        }
        setSubmitting(false);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: staffPayQueryKey() });
      navigation.popTo(
        "Salaries",
        { paid: { title: `Pagaste ${formatMoney(amount)} a ${firstName(name)}` } },
        { merge: true },
      );
    } catch {
      setFailure(approvalRefusal(null, name, row.role));
      setSubmitting(false);
    }
  };

  const ready = receiptAssetId !== null && receipt.uploading === null;
  const split = tablet && !inPanel && side !== null;
  const openSide = (next: PaySalarySide) => {
    if (!tablet) {
      if (next === "lines") navigation.navigate("SalaryLines", { statementId: statement.id });
      else navigation.navigate("SalaryPayoutQr", { staffMemberId: statement.staffMemberId, name });
    } else if (inPanel) {
      navigation.navigate("PaySalary", { statementId: statement.id, side: next });
    } else {
      setSide(next);
    }
  };

  const header = (
    <ScreenHeader
      backLabel={backLabel}
      eyebrow={payEyebrow(row)}
      eyebrowBare
      onBack={() => navigation.goBack()}
      tabletWidth={columnWidth}
      title={name}
    />
  );
  const body = (
    <ReviewColumn>
      {" "}
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        <PaySalaryHero amount={amount} onOpenQr={() => openSide("qr")} row={row} />
        <PaySalaryChanges>
          <LinkRow label="Cambiar monto" onPress={() => setSheet("amount")} />
          <ChangeRow
            label="Fecha del pago"
            onPress={() => setSheet("date")}
            value={paidOnLabel(paidOn, today)}
          />
        </PaySalaryChanges>
        <RowCard testID="pay-salary-details">
          {linesRow === null ? null : (
            <ValueLinkRow
              label={linesRow.label}
              onPress={() => openSide("lines")}
              selected={split && side === "lines"}
              value={linesRow.value}
            />
          )}
          <ValueLinkRow
            label="QR de cobro"
            onPress={row.payoutQr === "none" ? undefined : () => openSide("qr")}
            selected={split && side === "qr"}
            value={qrValue[row.payoutQr]}
          />
          {receipt.uploading === null ? (
            <ValueLinkRow
              icon={receiptAssetId === null ? undefined : "check"}
              label="Comprobante"
              onPress={receipt.start}
              testID="salary-receipt"
              value={receiptAssetId === null ? "Adjuntar" : "Adjunto"}
            />
          ) : "preparing" in receipt.uploading ? (
            <ReceiptUploadingRow testID="salary-receipt-uploading" title="Preparando foto…" />
          ) : (
            <ReceiptUploadingRow
              localUri={receipt.uploading.localUri}
              percentBesideBar
              progress={receipt.uploading.progress}
              testID="salary-receipt-uploading"
            />
          )}
        </RowCard>
        {[receipt.failure, failure].map((message) =>
          message === null ? null : (
            <View accessibilityRole="alert" key={message}>
              <NoticeRow danger message={message} />
            </View>
          ),
        )}
        {/* E-D32 «pie de acción»: the receipt first, then the payment (off while it uploads, E-D32i/j). */}
        <View style={[bodyScroll.end, styles.end]}>
          {totalBefore === null ? null : (
            <View accessibilityLiveRegion="polite" accessibilityRole="alert">
              <NoticeRow
                icon="info"
                message={`El monto cambió: antes era ${formatMoney(totalBefore)}. Si ya lo transferiste, ponlo en «Cambiar monto».`}
                testID="pay-salary-changed"
              />
            </View>
          )}
          {receiptAssetId === null && receipt.uploading === null ? (
            // Follow-up 339a (E-D32p to E-D32r): it takes her to the receipt, never off.
            <PrimaryButton
              label="Adjuntar comprobante"
              onPress={receipt.start}
              testID="pay-salary-attach"
            />
          ) : (
            <PrimaryButton
              busy={submitting}
              disabled={!ready}
              label="Marcar como pagado"
              onPress={() => void pay()}
              testID="pay-salary-submit"
            />
          )}
        </View>
      </FootScrollView>
    </ReviewColumn>
  );
  const sheets = (
    <>
      {sheet === "amount" ? (
        <AmountSheet
          centavos={amount}
          onClose={() => setSheet(null)}
          onSave={(centavos) => {
            // The same total is no change of hers: it keeps following the salary.
            setTotalBefore(null);
            changeDraft({ amount: centavos === statement.totalCentavos ? null : centavos });
            setSheet(null);
          }}
          visible
        />
      ) : null}
      {sheet === "date" ? (
        <PaidOnSheet
          day={paidOn}
          onClose={() => setSheet(null)}
          onSave={(day) => {
            changeDraft({ paidOn: day });
            setSheet(null);
          }}
          today={today}
          visible
        />
      ) : null}
    </>
  );
  if (split) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={() => setSide(null)}>
              {side === "lines" ? (
                <SalaryLinesScreen route={{ params: { statementId: statement.id } }} />
              ) : (
                <SalaryPayoutQrScreen
                  route={{ params: { name, staffMemberId: statement.staffMemberId } }}
                />
              )}
            </DetailPanel>
          }
          list={
            <>
              {header}
              {body}
            </>
          }
          testID="pay-salary-split"
        />
        {sheets}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      {body}
      {sheets}
    </Screen>
  );
}

/** Loads the statement from Sueldos' own list, as a push names only its id. */
export function PaySalaryScreen({ route }: { route: { params: PaySalaryParams } }) {
  const navigation = useNavigation<PaySalaryNavigation>();
  const backLabel = usePreviousScreenLabel();
  const columnWidth = useColumnWidth();
  const pay = useStaffPay();
  const frame = (content: ReactNode) => (
    <Screen style={styles.screen}>
      <ScreenHeader
        backLabel={backLabel}
        onBack={() => navigation.goBack()}
        tabletWidth={columnWidth}
        title="Pagar sueldo"
      />
      {content}
    </Screen>
  );
  if (pay.isPending) return frame(<LoadingState label="Cargando el sueldo" />);
  if (pay.isError || pay.data.status !== 200) {
    return frame(
      <QueryFailure label="No pudimos cargar el sueldo." onRetry={() => void pay.refetch()} />,
    );
  }
  const row = pay.data.data.rows.find((item) => item.statement.id === route.params.statementId);
  if (row === undefined || row.standing !== "to_pay") {
    return frame(
      // E-D32m: one of the few states whose board keeps a second line.
      <StateScreen
        illustration={illustrations.empty}
        layout="ground"
        note="Ya está pagado o todavía no se puede pagar."
        testIDPrefix="empty-state"
        title="Este sueldo no está por pagar"
      />,
    );
  }
  return <PayRow initialSide={route.params.side} row={row} />;
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm },
  screen: { paddingHorizontal: spacing.lg },
});
