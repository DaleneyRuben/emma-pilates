import {
  useGetAssistantClientInvoiceData,
  type AssistantCashPaymentDto,
  type PlanQuoteDto,
  formatMoney,
  formatListDate,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  FormScrollView,
  invoiceChoiceFrom,
  invoiceDataPayload,
  invoiceIncompleteNote,
  type InvoiceChoice,
  NoticeRow,
  PrimaryButton,
  Screen,
  spacing,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { BranchCard, useCashBranches } from "../ui/branch-chips";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { CenteredCard } from "./assistant-layout";
import { useAssistantWorkspace } from "./assistant-workspace";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import { describeClasses } from "./assistant-format";
import type { ClientContext } from "./client-overview-screen";
import { CloseOpenPurchase } from "./close-open-purchase";
import { deskSaleKey, deskSaleRecorded, saleStanding } from "./desk-sale-keys";
import {
  FrontDeskReceiptCard,
  StudioQrCard,
  type FrontDeskReceipt,
  type ReceiptSource,
  type ReceiptUploadState,
} from "./front-desk-receipt-card";
import { InvoiceSwitch } from "./invoice-switch";
import { loadReceiptUpload } from "./load-receipt-upload";
import { PaymentChargeBlock } from "./payment-charge-block";
import { PaymentDone } from "./payment-done";
import { PaymentMethodOptions, type PaymentMethod } from "./payment-method-options";
import { PaymentStartDays, usePaymentStartDays } from "./payment-start-days";
import { refreshClientAfterSale } from "./refresh-client-after-sale";

type ConfirmNavigation = {
  goBack: () => void;
  // Back to the tab's root, dropping plan and payment (S10 «Volver a Clientas»).
  popToTop: () => void;
};

// The transfer keeps the payment id the API answered, for the sale result's
// mistake report (ST-SALE-DONE).
type Sent =
  { kind: "cash"; result: AssistantCashPaymentDto } | { kind: "transfer"; paymentId: string };

const inReviewLine = "La clienta tiene un pago en revisión.";
const recordedLine = "Este pago ya quedó registrado.";

const openPurchaseLine = "La clienta tiene una compra en curso desde la app.";

const paymentProblems: Record<string, string> = {
  subscription_not_expired: "La clienta ya tiene un plan activo.",
  purchase_intent_open_exists: openPurchaseLine,
  branch_not_assigned: "Solo puedes registrar pagos en tus sucursales.",
  plan_not_purchasable: "Este plan ya no está disponible.",
  start_date_out_of_window: "Esa fecha de inicio no está disponible.",
  future_subscription_exists: "La clienta ya tiene un próximo plan.",
  start_date_before_booked_class:
    "La clienta tiene una clase reservada con su acceso actual. Elige un inicio después de esa clase.",
};

/**
 * S10 «Registrar pago», staff pick E3 C: what is collected on top, Efectivo
 * or QR as large options, «Empieza» as a strip of days, «Pide factura» as a
 * switch, and one button. Cash confirms at once; QR shows the studio QR,
 * takes a photo, and sends it from the same button. Once one way is pending
 * the other is off (FIX-028).
 */
export function ConfirmCashPaymentScreen({
  route,
}: {
  route: { params: ClientContext & { quote: PlanQuoteDto; renewalStartsOn?: string } };
}) {
  const { clientId, clientName, clientPhoto, quote, renewalStartsOn } = route.params;
  const navigation = useNavigation<ConfirmNavigation>();
  const workspace = useAssistantWorkspace();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const branches = useCashBranches();
  const branchId = branches.branch?.id ?? null;
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // The path the API holds as pending, from this screen or before it.
  const [lockedTo, setLockedTo] = useState<PaymentMethod | null>(null);
  // 337k (E-P02a): the API holds a payment in review, or this very sale with
  // other data (its first reply was lost), so nothing here can be sent.
  const [closedLine, setClosedLine] = useState<string | null>(null);
  // Reception closed the purchase that stopped this sale.
  const [purchaseClosed, setPurchaseClosed] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  // Kept while the form is open, although a lost reply refreshes her file.
  const [standing] = useState(() => saleStanding(queryClient, clientId));
  const today = boliviaCivilDate(new Date());
  const [startsOn, setStartsOn] = useState(today);
  // booking ADR-0013: a next Plan picks its day too, the day after by default.
  const [nextStart, setNextStart] = useState(renewalStartsOn);
  const [receipt, setReceipt] = useState<FrontDeskReceipt | null>(null);
  const [photographing, setPhotographing] = useState(false);
  // C10u: the photo on its way up; the card shows it with its progress.
  const [uploading, setUploading] = useState<ReceiptUploadState | null>(null);
  // PAY-007: prefilled from the Client's last sale; a failed read leaves «Sin factura».
  const lastInvoice = useGetAssistantClientInvoiceData(clientId, { fetcher });
  const [invoiceEdit, setInvoiceEdit] = useState<InvoiceChoice | null>(null);
  const invoice =
    invoiceEdit ??
    invoiceChoiceFrom(
      lastInvoice.data?.status === 200 ? (lastInvoice.data.data.invoiceData ?? null) : null,
    );
  const invoiceData = invoiceDataPayload(invoice);
  const hasDays = usePaymentStartDays(renewalStartsOn);
  const start = renewalStartsOn === undefined ? startsOn : nextStart;
  const amount = formatMoney(quote.priceCentavos);

  const refuse = (error: unknown, fallback: string) => {
    const code = error instanceof AssistantApiError ? error.code : null;
    // The sale may be recorded even so: her ficha must not show an old plan.
    void refreshClientAfterSale(queryClient, clientId);
    // The API already holds a pending payment: the form gives way to its line.
    if (code === "payment_pending_exists") {
      setClosedLine(inReviewLine);
      return;
    }
    if (code === "idempotency_key_reused") {
      deskSaleRecorded(clientId);
      setClosedLine(recordedLine);
      return;
    }
    setFailure((code !== null ? paymentProblems[code] : undefined) ?? fallback);
  };

  const chooseReceipt = async (source: ReceiptSource) => {
    if (photographing) return;
    setPhotographing(true);
    setFailure(null);
    try {
      const { chooseTransferReceipt } = await loadReceiptUpload();
      const chosen = await chooseTransferReceipt(fetcher, source, setUploading);
      if (chosen !== null) setReceipt(chosen);
    } catch {
      setFailure("No pudimos subir la foto. Inténtalo de nuevo.");
    } finally {
      setUploading(null);
      setPhotographing(false);
    }
  };

  const sendReceipt = async () => {
    if (branchId === null || receipt === null || invoiceData === "incomplete") return;
    setSubmitting(true);
    setFailure(null);
    try {
      const recorded = await api.recordFrontDeskTransfer(
        deskSaleKey(clientId, standing),
        clientId,
        quote.id,
        branchId,
        receipt.imageAssetId,
        start,
        invoiceData,
      );
      deskSaleRecorded(clientId);
      void refreshClientAfterSale(queryClient, clientId);
      setLockedTo("qr");
      setSent({ kind: "transfer", paymentId: recorded.id });
    } catch (error) {
      refuse(error, "No pudimos enviar el comprobante. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  const confirm = async () => {
    if (branchId === null || invoiceData === "incomplete") return;
    setSubmitting(true);
    setFailure(null);
    try {
      const recorded = await api.recordCashPayment(
        deskSaleKey(clientId, standing),
        clientId,
        quote.id,
        branchId,
        start,
        invoiceData,
      );
      deskSaleRecorded(clientId);
      await refreshClientAfterSale(queryClient, clientId);
      setLockedTo("cash");
      setSent({ kind: "cash", result: recorded });
    } catch (error) {
      refuse(error, "No pudimos registrar el pago. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent !== null) {
    const result = sent.kind === "cash" ? sent.result : null;
    return (
      <Screen style={styles.screen}>
        <PaymentDone
          amount={result === null ? amount : formatMoney(result.payment.amountDueCentavos)}
          classes={describeClasses(result?.payment.classAllowance ?? quote.classAllowance)}
          client={{ clientId, clientName, clientPhoto }}
          endsOn={result?.subscription ? formatListDate(result.subscription.endsOn) : undefined}
          kind={sent.kind}
          onBack={() => {
            if (workspace.split) workspace.show({ view: "overview", clientId });
            // Back to the tab's root: Clientas' search, or Hoy when the sale began there (E7).
            navigation.popToTop();
          }}
          paymentId={sent.kind === "cash" ? sent.result.payment.id : sent.paymentId}
          scheduled={renewalStartsOn !== undefined}
          startsOn={nextStart === undefined ? undefined : formatListDate(nextStart)}
        />
      </Screen>
    );
  }

  const cash = method === "cash";
  const purchaseInTheWay = failure === openPurchaseLine;
  // E-P02b, E-P03a/b, E-P05: a disabled button's label is its reason; while
  // the photo uploads (E-P05c/d) it only waits, with its own words.
  const branchMissing = branchId === null ? "Elige la sucursal" : undefined;
  // Redesign E-P02 (rule 27): the refusal (red, E-P02c) and the button end
  // the form, with no loose line.
  const footer = (
    <View style={styles.end} testID="payment-actions">
      {failure !== null ? <NoticeRow bordered danger message={failure} /> : null}
      {purchaseInTheWay ? (
        <CloseOpenPurchase
          api={api}
          clientId={clientId}
          clientName={clientName}
          onClosed={() => {
            setFailure(null);
            setPurchaseClosed(true);
          }}
          onGone={() => setFailure(null)}
          onSent={() => setClosedLine(inReviewLine)}
        />
      ) : null}
      {cash ? (
        <PrimaryButton
          busy={submitting}
          disabled={
            branchId === null ||
            invoiceData === "incomplete" ||
            lockedTo === "qr" ||
            purchaseInTheWay
          }
          disabledReason={branchMissing ?? invoiceIncompleteNote(invoice) ?? undefined}
          label={`Confirmar ${amount} en efectivo`}
          onPress={() => void confirm()}
          testID="cash-confirm"
        />
      ) : (
        <PrimaryButton
          busy={submitting}
          disabled={
            branchId === null ||
            receipt === null ||
            uploading !== null ||
            invoiceData === "incomplete" ||
            lockedTo === "cash" ||
            purchaseInTheWay
          }
          disabledReason={
            branchMissing ??
            (uploading !== null
              ? undefined
              : receipt === null
                ? "Falta el comprobante"
                : (invoiceIncompleteNote(invoice) ?? undefined))
          }
          label={`Confirmar ${amount} por QR`}
          onPress={() => void sendReceipt()}
          testID="front-desk-send"
        />
      )}
    </View>
  );

  return (
    <Screen style={styles.screen}>
      {/* E-P02T: the back link spans the screen at the gutter; the form is centred. */}
      <BackBar back="Elige un plan" onBack={() => navigation.goBack()} title="Registrar pago" />
      <CenteredCard maxWidth={520} style={styles.column}>
        <View style={bodyScroll.clip}>
          <FormScrollView contentContainerStyle={bodyScroll.content}>
            <PaymentChargeBlock
              clientName={clientName}
              clientPhoto={clientPhoto}
              pending={!cash && closedLine === null}
              quote={quote}
            />
            {closedLine !== null ? (
              // 337k (E-P02a, E-P02aT): the summary and one neutral line, no form.
              <View style={styles.end}>
                <NoticeRow icon="info" message={closedLine} testID="payment-in-review" />
              </View>
            ) : (
              <>
                <PaymentMethodOptions
                  lockedTo={lockedTo}
                  onSelect={(next) => {
                    setMethod(next);
                    setFailure(null);
                    // The receipt's module loads while she reads the QR, so the
                    // first photo does not wait for it (test session, Android).
                    if (next !== "cash") void loadReceiptUpload().catch(() => undefined);
                  }}
                  selected={method}
                />
                {cash ? null : (
                  <>
                    <StudioQrCard />
                    <FrontDeskReceiptCard
                      onChoose={(source) => void chooseReceipt(source)}
                      receipt={receipt}
                      uploading={uploading}
                    />
                  </>
                )}
                <PaymentStartDays
                  onSelect={renewalStartsOn === undefined ? setStartsOn : setNextStart}
                  renewalStartsOn={renewalStartsOn}
                  selected={start ?? startsOn}
                  today={today}
                />
                {/* PAY-007: cash and QR alike (owner, 2026-11-28). */}
                <InvoiceSwitch onChange={setInvoiceEdit} underDays={hasDays} value={invoice} />
                <BranchCard
                  label={cash ? "Sucursal donde recibes el efectivo" : "Sucursal de la venta"}
                  onSelect={branches.select}
                  options={branches.options}
                  selectedId={branchId}
                  testIDPrefix="cash-branch"
                />
                {footer}
              </>
            )}
          </FormScrollView>
        </View>
      </CenteredCard>
      {purchaseClosed ? (
        <BrandToast
          onClose={() => setPurchaseClosed(false)}
          title="Compra cerrada. Ya puedes cobrarle."
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { gap: 0 },
  end: { gap: spacing.sm, marginTop: spacing.xs },
  screen: { paddingHorizontal: spacing.lg },
});
