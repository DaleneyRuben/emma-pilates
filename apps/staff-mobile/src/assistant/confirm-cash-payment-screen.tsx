import {
  getGetStudioRulesQueryKey,
  getQuoteAssistantClientPlansQueryKey,
  useGetAssistantClientInvoiceData,
  type AssistantCashPaymentDto,
  type PlanQuoteDto,
  formatMoney,
  formatListDate,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  invoiceChoiceFrom,
  invoiceDataPayload,
  type InvoiceChoice,
  NoticeRow,
  discountDeadline,
  priceChangeOf,
  PriceChangedSheet,
  priceForStart,
  Screen,
  spacing,
  usePriceChange,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { BranchCard, useCashBranches } from "../ui/branch-chips";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { ClippedFormScrollView } from "../ui/foot-column";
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
import { PaymentActions } from "./payment-actions";
import { PaymentChargeBlock } from "./payment-charge-block";
import { PaymentDone } from "./payment-done";
import { PaymentMethodOptions, type PaymentMethod } from "./payment-method-options";
import { PaymentStartDays, usePaymentStartDay } from "./payment-start-days";
import { refreshClientAfterSale } from "./refresh-client-after-sale";
import { noPlanSaleLine } from "./plan-sale-line";
import { useQrHold } from "./use-qr-hold";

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

/** What reception was doing when the API named another price. */
type Asking = "cash" | "send-qr" | "show-qr";

const confirmLabels: Record<Asking, (amount: string) => string> = {
  cash: (amount) => `Confirmar ${amount} en efectivo`,
  "send-qr": (amount) => `Confirmar ${amount} por QR`,
  "show-qr": (amount) => `Mostrar QR por ${amount}`,
};

const paymentProblems: Record<string, string> = {
  subscription_not_expired: "La clienta ya tiene un plan activo.",
  purchase_intent_open_exists: openPurchaseLine,
  branch_not_assigned: "Solo puedes registrar pagos en tus sucursales.",
  opening_date_not_set: noPlanSaleLine,
  plan_not_purchasable: "Este plan ya no está disponible.",
  start_date_out_of_window: "Esa fecha de inicio no está disponible.",
  future_subscription_exists: "La clienta ya tiene un próximo plan.",
  start_date_before_booked_class:
    "La clienta tiene una clase reservada con su acceso actual. Elige un inicio después de esa clase.",
};

/**
 * S10 «Registrar pago», staff pick E3 C: what is collected on top, Efectivo
 * or QR as large options with neither chosen on entry (15A), «Empieza» as a
 * strip of days, «Pide factura» as a switch, and one button. Cash confirms at once; QR shows the studio QR,
 * takes a photo, and sends it from the same button. Once one way is pending
 * the other is off (FIX-028).
 */
export function ConfirmCashPaymentScreen({
  route,
}: {
  route: { params: ClientContext & { quote: PlanQuoteDto; renewalStartsOn?: string } };
}) {
  const { clientId, clientName, clientPhoto, renewalStartsOn } = route.params;
  const navigation = useNavigation<ConfirmNavigation>();
  const workspace = useAssistantWorkspace();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const price = usePriceChange();
  const plan = price.priced(route.params.quote);
  const hold = useQrHold(api, clientId);
  const branches = useCashBranches();
  const branchId = branches.branch?.id ?? null;
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [asking, setAsking] = useState<Asking>("cash");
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
  const [chosenStart, setChosenStart] = useState<string | null>(null);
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
  const firstDay = usePaymentStartDay(renewalStartsOn, today);
  const start = nextStart ?? chosenStart ?? firstDay;
  // Owner, 2026-12-23: the amount is the one of the chosen day.
  const quote = priceForStart(plan, start);
  const amount = formatMoney(quote.priceCentavos);

  const refuse = (error: unknown, fallback: string) => {
    const code = error instanceof AssistantApiError ? error.code : null;
    // The sale may be recorded even so: her ficha must not show an old plan.
    void refreshClientAfterSale(queryClient, clientId);
    // Her ficha behind the form stops offering the sale too.
    if (code === "opening_date_not_set")
      void queryClient.invalidateQueries({ queryKey: getGetStudioRulesQueryKey() });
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

  // 15A: with no QR to show neither way stays chosen, and her place goes back.
  const unchoose = () => {
    setMethod(null);
    hold.release();
  };

  // Everything the desk asks of the API goes at the amount on screen. When it
  // is another one, «El precio cambió» asks before trying again (ADR-0019).
  const attempt = async (
    kind: Asking,
    shownCentavos: number,
    fallback: string,
    work: () => Promise<void>,
  ) => {
    setSubmitting(true);
    setFailure(null);
    setAsking(kind);
    try {
      await work();
      price.settle();
    } catch (error) {
      const change =
        error instanceof AssistantApiError ? priceChangeOf(error.problem, shownCentavos) : null;
      if (change === null) {
        price.settle();
        if (kind === "show-qr") unchoose();
        refuse(error, fallback);
        return;
      }
      price.ask(change);
      void queryClient.invalidateQueries({
        queryKey: getQuoteAssistantClientPlansQueryKey(clientId),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const showQr = (shownCentavos: number, day: string | undefined = start) =>
    attempt("show-qr", shownCentavos, "No pudimos mostrar el QR. Inténtalo de nuevo.", async () => {
      await hold.show({ planId: quote.id, startsOn: day, expectedAmountCentavos: shownCentavos });
      setMethod("qr");
      // The receipt's module loads while she reads the QR, so the first photo
      // does not wait for it (test session, Android).
      void loadReceiptUpload().catch(() => undefined);
    });

  const payInCash = () => {
    setMethod("cash");
    setFailure(null);
    hold.release();
  };

  const chooseDay = (day: string) => {
    if (renewalStartsOn === undefined) setChosenStart(day);
    else setNextStart(day);
    price.dayChanged(plan);
    const dayPlan = plan.discountStartsBy === undefined ? plan : route.params.quote;
    // The day can change what she pays, and the QR is already on screen.
    if (method === "qr") void showQr(priceForStart(dayPlan, day).priceCentavos, day);
  };

  const sendReceipt = async (shownCentavos: number) => {
    if (branchId === null || receipt === null || invoiceData === "incomplete") return;
    const failed = "No pudimos enviar el comprobante. Inténtalo de nuevo.";
    await attempt("send-qr", shownCentavos, failed, async () => {
      const recorded = await api.recordFrontDeskTransfer(
        deskSaleKey(clientId, standing),
        clientId,
        quote.id,
        branchId,
        receipt.imageAssetId,
        start,
        invoiceData,
        shownCentavos,
      );
      deskSaleRecorded(clientId);
      hold.sold();
      void refreshClientAfterSale(queryClient, clientId);
      setLockedTo("qr");
      setSent({ kind: "transfer", paymentId: recorded.id });
    });
  };

  const confirm = async (shownCentavos: number) => {
    if (branchId === null || invoiceData === "incomplete") return;
    const failed = "No pudimos registrar el pago. Inténtalo de nuevo.";
    await attempt("cash", shownCentavos, failed, async () => {
      const recorded = await api.recordCashPayment(
        deskSaleKey(clientId, standing),
        clientId,
        quote.id,
        branchId,
        start,
        invoiceData,
        shownCentavos,
      );
      deskSaleRecorded(clientId);
      await refreshClientAfterSale(queryClient, clientId);
      setLockedTo("cash");
      setSent({ kind: "cash", result: recorded });
    });
  };

  const sendAt: Record<Asking, (shownCentavos: number) => Promise<void>> = {
    cash: confirm,
    "send-qr": sendReceipt,
    "show-qr": showQr,
  };

  const keepNewPrice = () => {
    price.settle();
    // The QR on screen was for another amount: it is asked for again.
    if (asking === "show-qr") unchoose();
  };

  if (sent !== null) {
    const result = sent.kind === "cash" ? sent.result : null;
    const startsOn = result?.payment.startsOn ?? start;
    const scheduled = renewalStartsOn !== undefined || startsOn > today;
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
          scheduled={scheduled}
          startsOn={scheduled ? formatListDate(startsOn) : undefined}
        />
      </Screen>
    );
  }

  const cash = method === "cash";
  const qr = method === "qr";
  const name = clientName.trim().split(/\s+/)[0] ?? clientName;

  return (
    <Screen style={styles.screen}>
      {/* 15A: the back link and the title keep the edges of the centred form. */}
      <BackBar
        back="Elige un plan"
        onBack={() => navigation.goBack()}
        tabletWidth={520}
        title="Registrar pago"
      />
      <CenteredCard maxWidth={520} style={styles.column}>
        <ClippedFormScrollView>
          <PaymentChargeBlock
            clientName={clientName}
            clientPhoto={clientPhoto}
            pending={qr && closedLine === null}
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
                  if (submitting || next === method) return;
                  if (next === "cash") payInCash();
                  else void showQr(quote.priceCentavos);
                }}
                selected={method}
              />
              {!qr ? null : (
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
                discount={discountDeadline(plan, firstDay)}
                onSelect={chooseDay}
                renewalStartsOn={renewalStartsOn}
                selected={start}
                today={today}
              />
              {/* PAY-007: cash and QR alike (owner, 2026-11-28). */}
              <InvoiceSwitch onChange={setInvoiceEdit} value={invoice} />
              <BranchCard
                label={cash ? "Sucursal donde recibes el efectivo" : "Sucursal de la venta"}
                onSelect={branches.select}
                options={branches.options}
                selectedId={branchId}
                testIDPrefix="cash-branch"
              />
              <PaymentActions
                amount={amount}
                branchMissing={branchId === null}
                closePurchase={
                  failure === openPurchaseLine ? (
                    <CloseOpenPurchase
                      api={api}
                      clientId={clientId}
                      onClosed={() => {
                        setFailure(null);
                        setPurchaseClosed(true);
                      }}
                      onGone={() => setFailure(null)}
                      onSent={() => setClosedLine(inReviewLine)}
                    />
                  ) : null
                }
                failure={failure}
                invoice={invoice}
                lockedTo={lockedTo}
                method={method}
                onConfirm={() =>
                  void (cash ? confirm(quote.priceCentavos) : sendReceipt(quote.priceCentavos))
                }
                receipt={uploading !== null ? "uploading" : receipt === null ? "missing" : "ready"}
                submitting={submitting}
              />
            </>
          )}
        </ClippedFormScrollView>
      </CenteredCard>
      {purchaseClosed ? (
        <BrandToast
          onClose={() => setPurchaseClosed(false)}
          title="Compra cerrada. Ya puedes cobrarle."
        />
      ) : null}
      <PriceChangedSheet
        busy={submitting}
        change={price.change}
        confirmLabel={(newAmount) => confirmLabels[asking](newAmount)}
        onClose={keepNewPrice}
        onConfirm={() => {
          if (price.change !== null) void sendAt[asking](price.change.amountDueCentavos);
        }}
        warning={`Avísale a ${name} antes de ${asking === "show-qr" ? "mostrar el QR" : "cobrar"}.`}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { gap: 0 },
  end: { gap: spacing.sm, marginTop: spacing.xs },
  screen: { paddingHorizontal: spacing.lg },
});
