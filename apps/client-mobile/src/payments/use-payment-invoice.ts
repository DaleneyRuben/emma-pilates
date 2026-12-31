import {
  getGetCurrentClientInvoiceDataQueryKey,
  saveCurrentClientInvoiceData,
  useGetCurrentClientInvoiceData,
} from "@pilates/api-contracts";
import type { InvoiceData } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useClientFetcher } from "../client-fetcher";

/**
 * Follow-up 294 §3: the invoice of one payment. It starts from the data she
 * saved and «Pedir factura en cada pago»; another receipt after a rejection
 * keeps that payment's choice instead (`kept`, absent on a first payment).
 */
export function usePaymentInvoice(
  kept: InvoiceData | null | undefined,
  /** Whether there is a choice to keep is still being read. */
  keptUnknown = false,
) {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const read = useGetCurrentClientInvoiceData({ fetcher });
  const view = read.data?.status === 200 ? read.data.data : null;
  const saved = view?.savedInvoiceData ?? null;
  const every = view?.invoiceEveryPayment ?? false;
  const [edit, setEdit] = useState<{ data: InvoiceData | null; on: boolean } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const choice =
    edit ??
    (kept !== undefined
      ? { data: kept ?? saved, on: kept !== null }
      : { data: saved, on: every && saved !== null });

  // Saving from a payment keeps her setting; a first save asks for the
  // invoice on every payment, as «Guardar para próximos pagos» says.
  const save = async (data: InvoiceData) => {
    setSaveFailed(false);
    try {
      const saving = await saveCurrentClientInvoiceData(
        { invoiceData: data, invoiceEveryPayment: saved === null ? true : every },
        undefined,
        fetcher,
      );
      if (saving.status !== 200) throw new Error("save_failed");
      await queryClient.invalidateQueries({ queryKey: getGetCurrentClientInvoiceDataQueryKey() });
    } catch {
      setSaveFailed(true);
    }
  };

  return {
    choice,
    /** Her saved choice is still being read: the payment waits for it. */
    loading: read.isPending || keptUnknown,
    saveFailed,
    /** What the payment sends: the data, or null for «Sin factura». */
    payload: choice.on ? choice.data : null,
    /** Her setting asks for an invoice that this payment turned off (C10w). */
    skipped: !choice.on && every && choice.data !== null,
    /** The last sale's data, to fill an empty sheet. */
    prefill: choice.data ?? view?.invoiceData ?? null,
    turnOff: () => setEdit({ ...choice, on: false }),
    turnOn: () => setEdit({ ...choice, on: true }),
    use: (data: InvoiceData, keep: boolean) => {
      setEdit({ data, on: true });
      if (keep) void save(data);
    },
  };
}
