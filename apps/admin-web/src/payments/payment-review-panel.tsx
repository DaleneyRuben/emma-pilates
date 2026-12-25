import { formatDateTime, formatListDate } from "@pilates/api-contracts";
import type { AdminPaymentDto, PaymentReviewDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useContext, useState, type ReactNode } from "react";
import { isApiError } from "../api/problem";
import { LoadingArea } from "../components/page/loading-area";
import { QueryFailure } from "../components/page/query-failure";
import { InColumnContext } from "../components/panel/in-column-context";
import { SidePanelBody } from "../components/panel/side-panel";
import { SummaryRow } from "../components/panel/summary-rows";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { boliviaToday } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import { formatBolivianos } from "../lib/money";
import { PaymentDecision } from "./payment-decision";
import { paymentReviewQueryOptions } from "./payment-queries";
import { stateLabels } from "./payment-text";
import { ReceiptViewer } from "./receipt-viewer";
import { receiptPlaceClass, reviewCardClass } from "./review-layout";

// The amount asked is what the Client transferred. Credit is retired
// (PAY-005), so no Credit line is shown, even on an older Payment.
function AmountCard({ review }: { review: PaymentReviewDto }) {
  return (
    <section
      aria-labelledby="monto-a-verificar"
      className="flex items-center justify-between gap-2.5 rounded-[22px] bg-destacado px-[18px] py-3.5 text-sobre-destacado min-[700px]:flex-col min-[700px]:items-start min-[700px]:gap-2 min-[700px]:p-5"
    >
      <h3
        id="monto-a-verificar"
        className="max-w-[90px] tipo-etiqueta min-[700px]:max-w-none"
      >
        Monto a verificar
      </h3>
      <p className="tipo-monto whitespace-nowrap">
        {formatBolivianos(review.amountDueCentavos)}
      </p>
    </section>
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
  const day = formatListDate(review.startsOn);
  return review.nextPlan === true ? (
    <SummaryRow label="Próximo plan">Empieza el {day}</SummaryRow>
  ) : (
    <SummaryRow label="Empieza">{day}</SummaryRow>
  );
}

/** What to check beside the receipt, and whom the invoice is for (248). */
function ReviewRows({ review }: { review: PaymentReviewDto }) {
  const invoice = review.invoiceData ?? null;
  return (
    <dl className="flex flex-col divide-y divide-borde border-y border-borde text-texto">
      <SummaryRow label="Enviado" figure>
        {formatDateTime(review.submittedAt)}
      </SummaryRow>
      {review.state === "pending" ? null : (
        <SummaryRow label="Estado">{stateLabels[review.state]}</SummaryRow>
      )}
      {review.state === "rejected" ? (
        <SummaryRow label="Motivo">{review.rejectionReason || "—"}</SummaryRow>
      ) : null}
      <StartRow review={review} />
      {invoice === null ? (
        <SummaryRow label="Factura">No la pidió</SummaryRow>
      ) : (
        <>
          <SummaryRow label="NIT o CI" figure>
            {invoice.taxId}
          </SummaryRow>
          <SummaryRow label="Factura a nombre de">{invoice.name}</SummaryRow>
        </>
      )}
    </dl>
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
  const [writing, setWriting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const pending = review.state === "pending";
  const rejecting = writing && pending;
  const problem = pending ? failure : null;
  return (
    <ReviewFrame>
      <AmountCard review={review} />
      <ReceiptViewer
        receiptUrl={review.receiptUrl ?? null}
        receiptMissing={review.receipt === null}
        mediaType={review.receipt?.mediaType}
        clientName={review.clientName}
        room={rejecting ? "reason" : problem === null ? "whole" : "notice"}
        onRetry={onRetry}
      />
      {/* The reason takes the rows' place while it is written. */}
      {rejecting ? null : <ReviewRows review={review} />}
      {pending ? null : (
        <NeutralNotice icon="info">
          Otra persona ya decidió este pago.
        </NeutralNotice>
      )}
      {problem === null ? null : <InlineError>{problem}</InlineError>}
      {pending ? (
        <PaymentDecision
          review={review}
          clientId={clientId}
          rejecting={rejecting}
          onRejecting={setWriting}
          onFailure={setFailure}
          onDone={onDone}
        />
      ) : null}
    </ReviewFrame>
  );
}

function ReviewFrame({ children }: { children: ReactNode }) {
  const inColumn = useContext(InColumnContext);
  return (
    <div
      className={cn(
        "flex flex-1 flex-col",
        inColumn ? undefined : "py-3.5 md:px-6 md:pb-[18px]",
      )}
    >
      <div className={reviewCardClass}>{children}</div>
    </div>
  );
}

const line = "block h-3 rounded-[10px] bg-suave";

function LoadingReview() {
  const inColumn = useContext(InColumnContext);
  return (
    <ReviewFrame>
      <LoadingArea label="Cargando el pago…" delayed>
        <div className="flex flex-col gap-[22px]">
          <span className="block h-[76px] rounded-[22px] bg-suave min-[700px]:h-[124px]" />
          <span
            className={cn(
              "block h-[430px] rounded-control bg-suave",
              receiptPlaceClass(inColumn),
            )}
          />
          <span className={line} />
          <span className={line} />
          <span className={line} />
        </div>
      </LoadingArea>
    </ReviewFrame>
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

  if (review.isPending) return <LoadingReview />;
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
