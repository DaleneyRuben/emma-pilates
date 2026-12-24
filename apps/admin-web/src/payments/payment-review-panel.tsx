import { formatDateTime } from "@pilates/api-contracts";
import type { AdminPaymentDto, PaymentReviewDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { isApiError } from "../api/problem";
import { LoadingPayment } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { SidePanelBody } from "../components/panel/side-panel";
import {
  SummaryBlock,
  SummaryRow,
  SummaryRows,
} from "../components/panel/summary-rows";
import { QrCode, User } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { boliviaToday, formatLongDay } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import { PaymentDecision } from "./payment-decision";
import { paymentReviewQueryOptions } from "./payment-queries";
import { stateLabels } from "./payment-text";
import { ReceiptViewer } from "./receipt-viewer";

// The amount asked is what the Client transferred. Credit is retired
// (PAY-005), so no Credit line is shown, even on an older Payment.
function AmountCard({ review }: { review: PaymentReviewDto }) {
  return (
    <section
      aria-labelledby="monto-a-verificar"
      className="relative flex flex-col gap-1.5 overflow-hidden rounded-hero bg-destacado px-5 pt-5 pb-[62px] text-sobre-destacado"
    >
      <img
        src="/ilustraciones/cobra-ancha.png"
        alt=""
        className="pointer-events-none absolute -right-2.5 bottom-[18px] w-[170px] mask-[linear-gradient(90deg,transparent_0,#000_40%),linear-gradient(#000_78%,transparent_98%)] mask-intersect md:w-[200px]"
      />
      <h3 id="monto-a-verificar" className="relative tipo-etiqueta">
        Monto a verificar
      </h3>
      <p className="relative tipo-cifra-grande tabular">
        {formatBolivianos(review.amountDueCentavos)}
      </p>
      <p className="relative flex max-w-[230px] items-start gap-1.5 tipo-compacto">
        <User size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        {`${review.clientName} · ${review.planName}`}
      </p>
      <p className="relative flex items-center gap-1.5 tipo-compacto tabular">
        <QrCode size={16} aria-hidden="true" className="shrink-0" />
        {`QR · ${formatDateTime(review.submittedAt)}`}
      </p>
    </section>
  );
}

/** Someone else decided it: how, and why when it was refused. */
function Decided({ review }: { review: PaymentReviewDto }) {
  if (review.state === "pending") return null;
  return (
    <>
      <NeutralNotice icon="info">
        Otra persona ya decidió este pago.
      </NeutralNotice>
      <SummaryRows>
        <SummaryRow label="Estado">{stateLabels[review.state]}</SummaryRow>
        <SummaryRow label="Motivo">{review.rejectionReason || "—"}</SummaryRow>
      </SummaryRows>
    </>
  );
}

// FIX-052 (walkthrough n.º 47): a Plan that starts later, above all her next
// Plan queued after the current one, says when, as the Staff app does.
function StartRow({ review }: { review: PaymentReviewDto }) {
  // A rejected or voided sale never starts, and an Evaluation is no Plan.
  if (
    (review.state !== "pending" && review.state !== "confirmed") ||
    review.kind === "evaluation" ||
    review.startsOn === undefined ||
    review.startsOn <= boliviaToday()
  ) {
    return null;
  }
  const day = formatLongDay(review.startsOn);
  return (
    <SummaryRows>
      {review.nextPlan === true ? (
        <SummaryRow label="Próximo plan">Empieza el {day}</SummaryRow>
      ) : (
        <SummaryRow label="Empieza">{day}</SummaryRow>
      )}
    </SummaryRows>
  );
}

// FIX-044 (follow-up 248): whether she asked for an invoice and in whose
// name; it is uploaded once the payment is confirmed.
function InvoiceRequest({ review }: { review: PaymentReviewDto }) {
  const data = review.invoiceData ?? null;
  return (
    <>
      <SummaryBlock title="Factura">
        {data === null ? (
          <SummaryRow label="Factura">
            <span className="flex flex-col">
              <span>Sin factura</span>
              <span>No la pidió</span>
            </span>
          </SummaryRow>
        ) : (
          <>
            <SummaryRow label="NIT o CI" figure>
              {data.taxId}
            </SummaryRow>
            <SummaryRow label="A nombre de">{data.name}</SummaryRow>
            <SummaryRow label="Estado">Por emitir</SummaryRow>
          </>
        )}
      </SummaryBlock>
      {data !== null && review.state === "pending" ? (
        <NeutralNotice icon="info" still>
          Podrás subir la factura cuando confirmes el pago.
        </NeutralNotice>
      ) : null}
    </>
  );
}

function ReviewBody({
  review,
  clientId,
  onRetry,
  onDone,
}: {
  review: PaymentReviewDto;
  clientId: string;
  onRetry: () => Promise<unknown>;
  onDone: (notice: string) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  return (
    <>
      <SidePanelBody>
        <Decided review={review} />
        <AmountCard review={review} />
        <StartRow review={review} />
        <ReceiptViewer
          receiptUrl={review.receiptUrl ?? null}
          receiptMissing={review.receipt === null}
          mediaType={review.receipt?.mediaType}
          clientName={review.clientName}
          details={[
            "Transferencia QR",
            `${formatBolivianos(review.amountDueCentavos)} · ${formatDateTime(review.submittedAt)}`,
          ]}
          onRetry={onRetry}
        />
        {/* The reason takes the invoice's place while it is written. */}
        {rejecting && review.state === "pending" ? null : (
          <InvoiceRequest review={review} />
        )}
      </SidePanelBody>
      {review.state === "pending" ? (
        <PaymentDecision
          review={review}
          clientId={clientId}
          rejecting={rejecting}
          onRejecting={setRejecting}
          onDone={onDone}
        />
      ) : null}
    </>
  );
}

// AW29: the transfer under review, read fresh from the backend each time
// the panel opens (the Staff app may have decided it meanwhile).
export function PaymentReviewPanel({
  payment,
  onDone,
}: {
  payment: AdminPaymentDto;
  onDone: (notice: string) => void;
}) {
  const review = useQuery(paymentReviewQueryOptions(payment.id));

  if (review.isPending) {
    return (
      <SidePanelBody>
        <LoadingPayment amount>Cargando el pago…</LoadingPayment>
      </SidePanelBody>
    );
  }
  if (review.isError) {
    return (
      <SidePanelBody>
        {isApiError(review.error) &&
        review.error.code === "payment_not_found" ? (
          <InlineError>
            Este pago ya no existe. Cierra el panel y vuelve a abrir la lista.
          </InlineError>
        ) : (
          <QueryFailure
            error={review.error}
            what="el pago"
            onRetry={() => void review.refetch()}
          />
        )}
      </SidePanelBody>
    );
  }
  return (
    <ReviewBody
      review={review.data}
      clientId={payment.clientId}
      onRetry={() => review.refetch()}
      onDone={onDone}
    />
  );
}
