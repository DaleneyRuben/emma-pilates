import type { AdminPaymentDto } from "@pilates/api-contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download } from "../components/ui/icons";
import { CatalogPage, tightWithAsideQuery } from "../catalog/catalog-page";
import type { SearchChange } from "../catalog/catalog-search";
import { countFormat } from "../components/table/pagination";
import { SearchFilter } from "../components/table/search-filter";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { Button } from "../components/ui/button";
import { FilterChips } from "../components/ui/filter-chips";
import { saveFile } from "../lib/save-file";
import { useIsNarrowViewport, useMediaQuery } from "../shell/use-media-query";
import { InvoicePanel } from "./invoice-panel";
import { fetchAllPayments } from "./invoice-queries";
import { paymentActions } from "./payment-actions";
import { paymentCard } from "./payment-card";
import { paymentColumns, paymentTemplate } from "./payment-columns";
import {
  paymentTableQueryOptions,
  unissuedInvoiceCountQueryOptions,
} from "./payment-queries";
import { PaymentReviewPanel } from "./payment-review-panel";
import { PaymentSheet } from "./payment-sheet";
import { canOpenPayment } from "./payment-text";
import type { PaymentSearch, PaymentStatusFilter } from "./payment-search";
import { paymentsCsv, paymentsCsvName } from "./payments-csv";

/** One chip at a time: a state, or the invoices still to upload. */
type PaymentChip = Exclude<PaymentStatusFilter, "all"> | "unissued";

const chipOptions = (
  pendingCount: number | undefined,
  unissuedCount: number | undefined,
) =>
  [
    {
      value: "pending",
      label: "Por revisar",
      count: pendingCount || undefined,
    },
    { value: undefined, label: "Todos" },
    { value: "confirmed", label: "Confirmados" },
    { value: "rejected", label: "Rechazados" },
    { value: "voided", label: "Anulados" },
    {
      value: "unissued",
      label: "Factura por subir",
      count: unissuedCount || undefined,
    },
  ] as const;

const chipSearch = (chip: PaymentChip | undefined): Partial<PaymentSearch> =>
  chip === "unissued"
    ? { status: "all", invoice: "unissued", page: 1 }
    : { status: chip ?? "all", invoice: undefined, page: 1 };

const nouns: Record<PaymentStatusFilter, [string, string]> = {
  all: ["pago", "pagos"],
  pending: ["pago por revisar", "pagos por revisar"],
  confirmed: ["pago confirmado", "pagos confirmados"],
  rejected: ["pago rechazado", "pagos rechazados"],
  voided: ["venta anulada", "ventas anuladas"],
};

const empty: Record<PaymentStatusFilter, [string, string?]> = {
  pending: [
    "No hay pagos pendientes. Todo al día.",
    "Cuando una clienta envíe un comprobante, aparece aquí.",
  ],
  confirmed: ["Todavía no hay pagos confirmados."],
  rejected: ["Todavía no hay pagos rechazados."],
  voided: ["Todavía no hay ventas anuladas."],
  all: ["Todavía no hay pagos."],
};

// List 19: the new receipt of an observed Payment is reviewed only in the
// Staff app, so this page never says that nothing waits.
const newReceipts = (count: number): string =>
  count === 1
    ? "Hay un comprobante nuevo de un pago que no había llegado. Revísalo en la app Emma Pilates Staff."
    : `Hay ${countFormat.format(count)} comprobantes nuevos de pagos que no habían llegado. Revísalos en la app Emma Pilates Staff.`;

const pageSubtitle = (pending: number | undefined, receipts: number): string =>
  pending === undefined || (pending === 0 && receipts > 0)
    ? "Todo el estudio"
    : `Todo el estudio · ${pending === 0 ? "nada" : countFormat.format(pending)} por revisar`;

function EmptyPayments({
  search,
  receiptsInApp,
}: {
  search: PaymentSearch;
  receiptsInApp: number;
}) {
  const [message, hint] =
    search.q !== undefined
      ? [
          "No se encontró ningún pago.",
          "Revisa cómo escribiste el nombre de la clienta.",
        ]
      : search.invoice === "unissued"
        ? [
            "No hay facturas pendientes.",
            "Cuando una venta con datos de factura se confirma, aparece aquí.",
          ]
        : search.status === "pending" && receiptsInApp > 0
          ? ["No hay otros pagos pendientes."]
          : empty[search.status];
  return (
    <span className="flex flex-col items-center gap-1">
      <span>{message}</span>
      {hint === undefined ? null : <span>{hint}</span>}
    </span>
  );
}

/** On the phone, a sale with more to do than opening its panel. */
const asksFirst = (payment: AdminPaymentDto) =>
  paymentActions(payment).some(({ kind }) => kind === "void");

/** Under the panel's title, which already names her on the laptop (1A). */
const aboutPayment = (payment: AdminPaymentDto, phone: boolean) =>
  payment.state === "pending" && !phone
    ? payment.planName
    : `${payment.clientName} · ${payment.planName}`;

// AW28 (ADR-0006): every transfer Payment of the studio, for review from a
// desk; the Staff app's queue (S11/S12) works on the same Payments. Since
// PAY-007 the cash sales are listed too, with the Invoice Data, the
// «Factura emitida» mark, and the accountant's CSV (follow-up 147).
export function PaymentsPage({
  search,
  onSearchChange,
}: {
  search: PaymentSearch;
  onSearchChange: SearchChange<PaymentSearch>;
}) {
  const query = useQuery(paymentTableQueryOptions(search));
  const unissued = useQuery(unissuedInvoiceCountQueryOptions());
  const phone = useIsNarrowViewport();
  const tight = useMediaQuery(tightWithAsideQuery);
  const [asking, setAsking] = useState<{
    payment: AdminPaymentDto;
    open: () => void;
  } | null>(null);
  const [one, many] = nouns[search.status];
  const pendingCount = query.data?.pendingCount;
  const receiptsInApp = query.data?.regularizationCount ?? 0;
  const exportPayments = useMutation({
    mutationFn: () => fetchAllPayments(search),
    onSuccess: (rows) =>
      saveFile(
        paymentsCsvName(new Date()),
        paymentsCsv(rows),
        "text/csv;charset=utf-8",
      ),
  });

  return (
    <>
      <CatalogPage
        title="Pagos"
        subtitle={pageSubtitle(pendingCount, receiptsInApp)}
        loadingMessage="Cargando pagos…"
        loadingRows={5}
        what="los pagos"
        emptyMessage={
          <EmptyPayments search={search} receiptsInApp={receiptsInApp} />
        }
        panelTitles={{
          create: "Revisar pago",
          edit: (row) =>
            row.state !== "pending"
              ? "Factura"
              : phone
                ? "Revisar pago"
                : row.clientName,
        }}
        panelDescription={(row) => aboutPayment(row, phone)}
        receiptPanel={(row) => row.state === "pending"}
        canOpen={(row) => canOpenPayment(row) || (phone && asksFirst(row))}
        onTap={(payment, open) => {
          if (!phone || !asksFirst(payment)) return false;
          setAsking({ payment, open });
          return true;
        }}
        card={(row, open, _act, narrowed) =>
          paymentCard(row, open, {
            narrowed,
            onlyQr: search.status === "pending",
            tappable: canOpenPayment(row) || (phone && asksFirst(row)),
            menu: tight && !phone && search.status !== "pending",
          })
        }
        rows={search.status === "pending"}
        beside
        detailWidth={440}
        detailHead={(row) => ({ line: aboutPayment(row, phone) })}
        template={paymentTemplate}
        columnGap={tight ? 12 : 24}
        links={
          <Button
            variant="neutral"
            size="sm"
            busy={exportPayments.isPending}
            disabled={query.data === undefined}
            onClick={() => exportPayments.mutate()}
          >
            <Download size={16} aria-hidden="true" />
            Exportar CSV
          </Button>
        }
        filter={
          <div className="flex flex-col gap-3 md:gap-5">
            <FilterChips<PaymentChip>
              label="Estado"
              value={
                search.invoice ??
                (search.status === "all" ? undefined : search.status)
              }
              options={chipOptions(pendingCount, unissued.data)}
              onChange={(chip) => onSearchChange(chipSearch(chip))}
            />
            {/* RW-pagos: the few to review need no search (3-A5-04). */}
            {search.status === "pending" && search.q === undefined ? null : (
              <SearchFilter
                label="Buscar por clienta"
                value={search.q ?? ""}
                onChange={(text) =>
                  onSearchChange({ q: text === "" ? undefined : text, page: 1 })
                }
              />
            )}
            {search.status === "pending" && receiptsInApp > 0 ? (
              <NeutralNotice still icon="info">
                {newReceipts(receiptsInApp)}
              </NeutralNotice>
            ) : null}
            {exportPayments.isError ? (
              <InlineError>
                No pudimos exportar los pagos. Inténtalo de nuevo.
              </InlineError>
            ) : null}
          </div>
        }
        search={search}
        onPageChange={(page) => onSearchChange({ page })}
        rangeLabel={({ shown, totalItems }) =>
          `Mostrando ${countFormat.format(shown)} de ${countFormat.format(totalItems)} ${totalItems === 1 ? one : many}`
        }
        query={query}
        columns={paymentColumns}
        renderForm={(payment, done) =>
          payment === undefined ? null : payment.state === "pending" ? (
            <PaymentReviewPanel payment={payment} onDone={done} />
          ) : (
            <InvoicePanel payment={payment} />
          )
        }
      />
      {asking === null ? null : (
        <PaymentSheet
          payment={asking.payment}
          onOpenPanel={asking.open}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
}
