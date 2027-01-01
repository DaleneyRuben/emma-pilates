import { formatDateTime } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Banknote } from "../../components/ui/icons";
import { IconDisc } from "../../components/ui/icon-disc";
import { TextLink } from "../../components/ui/text-link";
import { formatBolivianos } from "../../lib/money";
import { methodLabels } from "../../payments/payments-csv";
import { PaymentStatePill } from "../../payments/payment-state-pill";
import { clientPaymentsQueryOptions } from "./client-file-queries";
import { ClientFileItem, ClientFileSection } from "./client-file-list";

// P03 Pagos, the Administrator's alone (ADR-0102, ADR-0108): her latest
// sales, each reviewed or voided on Dinero › Pagos.
export function ClientPaymentsTab({
  clientId,
  clientName,
}: {
  clientId: string;
  clientName: string;
}) {
  const payments = useQuery(clientPaymentsQueryOptions(clientId));
  return (
    <>
      <ClientFileSection
        title="Pagos"
        query={payments}
        what="sus pagos"
        loading="Cargando sus pagos…"
        empty="Todavía no tiene pagos."
      >
        {(page) =>
          page.items.map((payment) => (
            <ClientFileItem
              key={payment.id}
              lead={
                <IconDisc>
                  <Banknote size={20} aria-hidden="true" />
                </IconDisc>
              }
              title={
                <span className="tipo-titulo-fila">{payment.planName}</span>
              }
              aside={
                <span className="flex shrink-0 items-center justify-end gap-x-2 gap-y-1 max-[374.98px]:flex-col max-[374.98px]:items-end">
                  <span className="tipo-valor whitespace-nowrap tabular">
                    {formatBolivianos(payment.amountDueCentavos)}
                  </span>
                  <PaymentStatePill state={payment.state} />
                </span>
              }
            >
              <span className="tipo-secundario tabular">
                {formatDateTime(payment.submittedAt)} ·{" "}
                {methodLabels[payment.method]}
              </span>
            </ClientFileItem>
          ))
        }
      </ClientFileSection>
      {payments.data?.items.length === 0 ? null : (
        <TextLink asChild className="self-start">
          <Link
            to="/dinero/pagos"
            search={{ page: 1, pageSize: 20, status: "all", q: clientName }}
          >
            Ver en Dinero
          </Link>
        </TextLink>
      )}
    </>
  );
}
