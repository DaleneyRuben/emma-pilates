import { useGetTodayCashClose } from "@pilates/api-contracts";

import { usePendingInvoices } from "../invoices/invoices-screen";
import { useStaffFetcher } from "../staff-fetcher";
import { RowCard } from "../ui/card-pieces";
import { PlainRow } from "../ui/plain-rows";

/**
 * What is still to do at the front desk today (E7 pick A), as rows on one
 * white card under its «Pendientes» title, each with its icon on a disc (E-S01): the invoices to upload
 * (FIX-044) and the Branch's Cash Close. Transfer receipts are confirmed by an Administrator only, so they
 * are not the Assistant's to review here.
 */
export function TodayPending({
  branchId,
  onCashClose,
  onInvoices,
}: {
  branchId: string;
  onCashClose: () => void;
  onInvoices: () => void;
}) {
  const fetcher = useStaffFetcher();
  const { count: invoiceCount = 0 } = usePendingInvoices();
  const today = useGetTodayCashClose(
    { branchId },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  const cash = today.data?.status === 200 ? today.data.data : undefined;
  const closed = cash !== undefined && cash.close !== null;
  return (
    <RowCard label="Pendientes" testID="today-pending">
      {/* Redesign E-S01: the count pill says it; no detail line. */}
      <PlainRow
        icon="document"
        label="Facturas por subir"
        onPress={onInvoices}
        testID="today-invoices"
        value={invoiceCount > 0 ? String(invoiceCount) : undefined}
      />
      <PlainRow
        detail={closed ? "Ya está cerrada" : undefined}
        icon="lock"
        // Until it is known whether it was closed, the row does not ask to close it.
        label={cash !== undefined && !closed ? "Cerrar caja" : "Caja de hoy"}
        onPress={onCashClose}
        testID="today-cash-close"
      />
    </RowCard>
  );
}
