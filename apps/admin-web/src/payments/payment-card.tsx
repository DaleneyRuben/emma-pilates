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
  { tappable, menu }: { tappable: boolean; menu: boolean },
): RowCard => ({
  avatar: (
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
    saleLine(payment),
    <span key="fecha" className="tabular">
      {dateOf(payment)}
    </span>,
    ...(payment.voidReason ? [payment.voidReason] : []),
  ],
  amount: formatBolivianos(payment.amountDueCentavos),
  status: (selected) => (
    <PaymentStatePill state={payment.state} plain={selected} />
  ),
  // A laptop too narrow for the table keeps the row's «⋯».
  aside: menu ? (
    <PaymentRowMenu payment={payment} onOpen={() => open(payment)} />
  ) : undefined,
});
