import type { AdminPaymentDto } from "@pilates/api-contracts";
import { ClientPhoto } from "../components/client-photo";
import type { RowCard } from "../components/table/list-row";
import { formatBolivianos } from "../lib/money";
import { PaymentName } from "./payment-name";
import { PaymentRowMenu } from "./payment-row-menu";
import { PaymentStatePill } from "./payment-state-pill";
import { dateOf, saleLine } from "./payment-text";

/** RW-pagos: a Payment to review, and any on the phone or beside a panel. */
export const paymentCard = (
  payment: AdminPaymentDto,
  open: (row: AdminPaymentDto) => void,
  {
    tappable,
    menu,
    narrowed = false,
    onlyQr = false,
  }: {
    tappable: boolean;
    menu: boolean;
    /** Beside a receipt: no circle, chevron nor «Por revisar» (1A). */
    narrowed?: boolean;
    /** «Por revisar» holds only QR transfers: beside a receipt it says no way of paying. */
    onlyQr?: boolean;
  },
): RowCard => ({
  avatar: narrowed ? undefined : (
    <ClientPhoto
      name={payment.clientName}
      photo={payment.clientPhoto}
      size={40}
    />
  ),
  title: (
    <PaymentName
      payment={payment}
      onOpen={tappable ? () => open(payment) : undefined}
    />
  ),
  lines: [
    narrowed && onlyQr ? payment.planName : saleLine(payment),
    <span key="fecha" className="tabular">
      {dateOf(payment)}
    </span>,
    ...(payment.voidReason ? [payment.voidReason] : []),
  ],
  amount: formatBolivianos(payment.amountDueCentavos),
  status:
    narrowed && payment.state === "pending"
      ? undefined
      : (selected) => (
          <PaymentStatePill state={payment.state} plain={selected} />
        ),
  tagBelow: narrowed,
  chevron: !narrowed,
  // A laptop too narrow for the table keeps the row's «⋯».
  aside:
    menu && !narrowed ? (
      // Its place stays in the row that has none.
      <span className="block min-w-11">
        <PaymentRowMenu payment={payment} onOpen={() => open(payment)} />
      </span>
    ) : undefined,
});
