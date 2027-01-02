import { Facts } from "../components/ui/facts";
import { formatDateTime } from "@pilates/api-contracts";
import type { VoidedIncomeDto } from "@pilates/api-contracts";
import { formatBolivianos } from "../lib/money";

type VoidedSale = VoidedIncomeDto;

// A voided sale leaves the income totals and stays visible with its reason.
export function VoidedSales({ sales }: { sales: VoidedSale[] }) {
  if (sales.length === 0) return null;
  return (
    <section
      aria-label="Ventas anuladas"
      className="flex flex-col gap-1.5 rounded-tarjeta border border-borde bg-superficie px-4 py-3"
    >
      <h2 className="tipo-titulo-fila text-texto">Ventas anuladas</h2>
      <p className="tipo-secundario text-texto">
        No se cuentan en los totales. Anular corrige un error y no devuelve
        dinero.
      </p>
      <ul className="flex flex-col gap-2">
        {sales.map((sale) => (
          <li
            key={sale.paymentId}
            className="flex flex-wrap justify-between gap-2 tipo-secundario text-texto"
          >
            <span>{sale.voidReason}</span>
            <span className="text-texto tabular">
              <Facts>
                {formatBolivianos(sale.amountDueCentavos)} ·{" "}
                {formatDateTime(sale.voidedAt)}
              </Facts>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
