import { approvePayStatement, formatMoney, type StaffPayRowDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  DetailPanel,
  EmphasisCard,
  FootScrollView,
  useHeroTone,
  EmptyState,
  illustrations,
  ListDetail,
  LoadingState,
  PrimaryButton,
  QueryFailure,
  ReceiptUploadingRow,
  Screen,
  ScreenHeader,
  spacing,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../../staff-fetcher";
import { bodyScroll, RowCard, SoftNote } from "../../ui/card-pieces";
import { useIsTablet } from "../../ui/use-is-tablet";
import { ChangeRow, ValueLinkRow } from "./pay-salary-rows";
import type { SalariesParams } from "./salaries-screen";
import {
  firstName,
  moneyWithCents,
  paidOnLabel,
  payMonthName,
  salaryLinesRow,
  salaryReason,
  salaryRoleLabel,
} from "./salary-format";
import { SalaryLinesScreen } from "./salary-lines-screen";
import { SalaryPayoutQrScreen } from "./salary-payout-qr-screen";
import { AmountSheet, PaidOnSheet } from "./salary-sheets";
import { staffPayQueryKey, useStaffPay } from "./use-staff-pay";
import { useSalaryDraft } from "./salary-draft";
import { useSalaryReceipt } from "./use-salary-receipt";
import { usePreviousScreenLabel } from "../../ui/previous-screen-label";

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

// The approval's refusals (RFC 9457 codes), in her words.
const refusals: Record<string, string> = {
  salary_receipt_required: "Adjunta el comprobante para marcarlo como pagado.",
  date_in_future: "El pago no puede tener una fecha futura.",
  invalid_back_office_value: "Revisa el monto y la fecha del pago.",
  pay_statement_month_open: "Este sueldo todavía no se puede pagar: su mes sigue abierto.",
  pay_statement_already_paid: "Este sueldo ya estaba pagado. Vuelve a Sueldos para verlo.",
};
const failed = "No pudimos marcarlo como pagado. Inténtalo de nuevo.";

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
  // Audit SD-01 (E-D35T, E-D36T): on a tablet the lines and the QR stand
  // beside Pagar sueldo; from Sueldos' panel it first becomes the list column.
  const tablet = useIsTablet();
  const inPanel = useInDetailPanel();
  const [side, setSide] = useState<PaySalarySide | null>(initialSide ?? null);
  const backLabel = usePreviousScreenLabel();
  const heroTone = useHeroTone();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const today = boliviaCivilDate(new Date());
  const statement = row.statement;
  const name = statement.staffMemberName;
  const [draft, changeDraft] = useSalaryDraft(statement.id, {
    amount: statement.totalCentavos,
    paidOn: today,
    receiptAssetId: null,
  });
  const { amount, paidOn, receiptAssetId } = draft;
  const [sheet, setSheet] = useState<"amount" | "date" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const receipt = useSalaryReceipt((assetId) => changeDraft({ receiptAssetId: assetId }));
  const linesRow = salaryLinesRow(row);

  const pay = async () => {
    if (receiptAssetId === null) return;
    setSubmitting(true);
    setFailure(null);
    try {
      const response = await approvePayStatement(
        statement.id,
        {
          receiptImageAssetId: receiptAssetId,
          ...(amount === statement.totalCentavos ? {} : { amountCentavos: amount }),
          ...(paidOn === today ? {} : { paidOn }),
        },
        undefined,
        fetcher,
      );
      if (response.status !== 200) {
        const code = problemCode(response.data);
        setFailure((code === null ? undefined : refusals[code]) ?? failed);
        setSubmitting(false);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: staffPayQueryKey() });
      navigation.popTo(
        "Salaries",
        {
          paid: {
            title: `Pagaste ${formatMoney(amount)} a ${firstName(name)}`,
            note: "Le avisamos y ya lo ve en Mis pagos",
          },
        },
        { merge: true },
      );
    } catch {
      setFailure(failed);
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
      eyebrow={`${salaryRoleLabel(row)} · ${payMonthName(row)}`}
      eyebrowBare
      onBack={() => navigation.goBack()}
      title={name}
    />
  );
  const body = (
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      {/* Board D32T (rule 19): beside Sueldos, whose total is the hero, a white card. */}
      {/* E-D32a: the amount right under «Vas a pagar», what it pays below. */}
      <EmphasisCard eyebrow="Vas a pagar" testID="pay-salary-block" whiteInPanel>
        <Text tone={heroTone} variant="cifra-grande">
          {formatMoney(amount)}
        </Text>
        <Text tone={heroTone} variant="cuerpo">
          {salaryReason(row)}
        </Text>
      </EmphasisCard>
      <RowCard>
        <ChangeRow
          label="Monto"
          onPress={() => setSheet("amount")}
          value={moneyWithCents(amount)}
        />
        <ChangeRow
          label="Fecha del pago"
          onPress={() => setSheet("date")}
          value={paidOnLabel(paidOn, today)}
        />
      </RowCard>
      <RowCard>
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
            <SoftNote message={message} />
          </View>
        ),
      )}
      {/* Redesign (rule 27): the actions end the content, no footer panel. */}
      <View style={bodyScroll.end}>
        <PrimaryButton
          busy={submitting}
          disabled={!ready}
          disabledReason="Adjunta el comprobante para marcarlo como pagado."
          label="Marcar como pagado"
          onPress={() => void pay()}
          testID="pay-salary-submit"
        />
        {ready ? (
          <Text style={styles.centered} variant="secundario">
            {`Le avisamos a ${firstName(name)} y lo ve en Mis pagos.`}
          </Text>
        ) : null}
      </View>
    </FootScrollView>
  );
  const sheets = (
    <>
      {sheet === "amount" ? (
        <AmountSheet
          centavos={amount}
          onClose={() => setSheet(null)}
          onSave={(centavos) => {
            changeDraft({ amount: centavos });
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
  const pay = useStaffPay();
  const frame = (content: ReactNode) => (
    <Screen style={styles.screen}>
      <ScreenHeader backLabel={backLabel} onBack={() => navigation.goBack()} title="Pagar sueldo" />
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
      <EmptyState
        icon="check"
        illustration={illustrations.side}
        message="Ya está pagado o todavía no se puede pagar. Míralo en Sueldos."
        title="Este sueldo no está por pagar"
      />,
    );
  }
  return <PayRow initialSide={route.params.side} row={row} />;
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  screen: { paddingHorizontal: spacing.lg },
});
