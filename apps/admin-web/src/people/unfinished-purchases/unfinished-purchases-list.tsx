import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState, type ReactNode } from "react";
import { ClientPhoto } from "../../components/client-photo";
import { PageNotice } from "../../components/page/page-notice";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { DataTable } from "../../components/table/data-table";
import type { RowCard } from "../../components/table/list-row";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/empty-state";
import { MessageSquare } from "../../components/ui/icons";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { TextLink } from "../../components/ui/text-link";
import { formatBolivianos } from "../../lib/money";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { ClientPhone } from "../clients/client-phone";
import { ClosePurchaseDialog } from "./close-purchase-dialog";
import { deadlineLine, purchaseWhatsAppHref } from "./unfinished-purchase-copy";
import { unfinishedPurchasesQueryOptions } from "./unfinished-purchase-queries";

/** The rows are drawn by `purchaseCard` at every width. */
const purchaseColumns: ColumnDef<UnfinishedPurchaseDto>[] = [
  { accessorKey: "name", header: "Clienta" },
];

function PurchaseActions({
  purchase,
  onClose,
}: {
  purchase: UnfinishedPurchaseDto;
  onClose: () => void;
}) {
  const href = purchaseWhatsAppHref(purchase);
  return (
    <span className="flex flex-wrap items-center gap-2 md:min-w-[392px] md:justify-end">
      {href === null ? null : (
        <Button asChild variant="neutral" size="sm">
          <a href={href} target="_blank" rel="noreferrer">
            <MessageSquare size={16} aria-hidden="true" />
            Abrir WhatsApp
          </a>
        </Button>
      )}
      {purchase.open ? (
        <TextLink onClick={onClose} className="max-md:basis-full md:px-2">
          Cerrar compra
        </TextLink>
      ) : null}
    </span>
  );
}

const purchaseCard = (
  purchase: UnfinishedPurchaseDto,
  narrow: boolean,
  actions: ReactNode,
): RowCard => ({
  avatar: <ClientPhoto name={purchase.name} photo={purchase.photo} size={40} />,
  title: purchase.name,
  lines: [
    `${purchase.classAllowance} clases`,
    deadlineLine(purchase),
    <ClientPhone key="phone" phone={purchase.phone} />,
  ],
  ...(purchase.amountDueCentavos === null
    ? {}
    : { amount: formatBolivianos(purchase.amountDueCentavos) }),
  ...(narrow ? { foot: actions } : { aside: actions }),
});

function PurchaseGroup({
  title,
  purchases,
  onClose,
}: {
  title: string;
  purchases: UnfinishedPurchaseDto[];
  onClose: (purchase: UnfinishedPurchaseDto) => void;
}) {
  const narrow = useIsNarrowViewport();
  if (purchases.length === 0) return null;
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="mt-1.5 tipo-titulo-bloque">
        {`${title} · ${purchases.length}`}
      </h2>
      <DataTable
        columns={purchaseColumns}
        rows={purchases}
        rowId={(purchase) => purchase.purchaseIntentId}
        asRows
        card={(purchase) =>
          purchaseCard(
            purchase,
            narrow,
            <PurchaseActions
              purchase={purchase}
              onClose={() => onClose(purchase)}
            />,
          )
        }
      />
    </section>
  );
}

/** Who chose a plan in the app and did not send her receipt. */
export function UnfinishedPurchasesList() {
  const query = useQuery(unfinishedPurchasesQueryOptions());
  const [closing, setClosing] = useState<UnfinishedPurchaseDto | null>(null);
  const [closedName, setClosedName] = useState<string | null>(null);

  const dialog = (
    <>
      {closedName === null ? null : (
        <PageNotice>
          {`Cerraste la compra de ${closedName}. Ya puedes cobrarle.`}
        </PageNotice>
      )}
      {closing === null ? null : (
        <ClosePurchaseDialog
          purchase={closing}
          onDismiss={() => setClosing(null)}
          onClosed={(name) => {
            setClosing(null);
            setClosedName(name);
          }}
        />
      )}
    </>
  );

  if (query.isPending) {
    return <LoadingNotice>Cargando compras sin terminar…</LoadingNotice>;
  }
  if (query.isError) {
    return (
      <QueryFailure
        error={query.error}
        what="las compras sin terminar"
        onRetry={() => void query.refetch()}
      />
    );
  }
  const { items } = query.data;
  if (items.length === 0) {
    return (
      <>
        {dialog}
        <EmptyState title="Ninguna compra quedó a medias.">
          <span data-titled="">
            Aquí aparece quien empieza una compra en la app y no envía su
            comprobante.
          </span>
        </EmptyState>
      </>
    );
  }
  const ask = (purchase: UnfinishedPurchaseDto) => {
    setClosedName(null);
    setClosing(purchase);
  };
  return (
    <>
      {dialog}
      <NeutralNotice icon="info" still>
        Escribe una sola vez por compra. Salen de la lista cuando las contactas,
        envían su comprobante o pasan 3 días.
      </NeutralNotice>
      <PurchaseGroup
        title="Subieron la foto y falta enviarla"
        purchases={items.filter((item) => item.hasReceipt)}
        onClose={ask}
      />
      <PurchaseGroup
        title="No subieron la foto"
        purchases={items.filter((item) => !item.hasReceipt)}
        onClose={ask}
      />
    </>
  );
}
