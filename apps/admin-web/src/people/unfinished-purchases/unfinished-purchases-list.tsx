import {
  classCountLabel,
  type UnfinishedPurchaseDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState, type ReactNode } from "react";
import { isApiError } from "../../api/problem";
import { ClientPhoto } from "../../components/client-photo";
import { PageNotice } from "../../components/page/page-notice";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { DataTable } from "../../components/table/data-table";
import type { RowCard } from "../../components/table/list-row";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { EmptyState } from "../../components/ui/empty-state";
import { Check, MessageSquare } from "../../components/ui/icons";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { TextLink } from "../../components/ui/text-link";
import { formatBolivianos } from "../../lib/money";
import { useMediaQuery } from "../../shell/use-media-query";
import { ClientPhone } from "../clients/client-phone";
import { firstNameOf } from "../clients/health-pause/health-pause-copy";
import { ClosePurchaseDialog } from "./close-purchase-dialog";
import { deadlineLine, purchaseWhatsAppHref } from "./unfinished-purchase-copy";
import {
  unfinishedPurchasesQueryOptions,
  useMarkPurchaseContacted,
  useUndoPurchaseContacted,
} from "./unfinished-purchase-queries";

/** The rows are drawn by `purchaseCard` at every width. */
const purchaseColumns: ColumnDef<UnfinishedPurchaseDto>[] = [
  { accessorKey: "name", header: "Clienta" },
];

type Notice =
  | { kind: "closed" | "unmarked" | "gone"; name: string }
  | { kind: "marked" | "not-undone"; name: string; purchaseIntentId: string };

/** She sent her receipt, or it was closed: trying again changes nothing. */
const leftTheList = (error: unknown): boolean =>
  isApiError(error) &&
  (error.code === "purchase_intent_not_open" ||
    error.code === "purchase_intent_not_found");

type RowEvents = {
  onClose: (purchase: UnfinishedPurchaseDto) => void;
  onNotice: (notice: Notice) => void;
};

function PurchaseActions({
  purchase,
  onClose,
  onNotice,
}: RowEvents & { purchase: UnfinishedPurchaseDto }) {
  const mark = useMarkPurchaseContacted();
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
      {purchase.contactable ? (
        <Button
          variant="neutral"
          size="sm"
          busy={mark.isPending}
          onClick={() => {
            const { name, purchaseIntentId } = purchase;
            void mark
              .mutateAsync(purchaseIntentId)
              .then(() => onNotice({ kind: "marked", name, purchaseIntentId }))
              .catch((error: unknown) =>
                onNotice({
                  kind: leftTheList(error) ? "gone" : "unmarked",
                  name,
                }),
              );
          }}
        >
          <Check size={16} aria-hidden="true" />
          Contactada
        </Button>
      ) : null}
      {purchase.open ? (
        <TextLink
          onClick={() => onClose(purchase)}
          className="max-md:basis-full md:px-2"
        >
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
    classCountLabel(purchase.classAllowance),
    deadlineLine(purchase),
    <ClientPhone key="phone" phone={purchase.phone} />,
  ],
  amount: formatBolivianos(purchase.amountDueCentavos),
  ...(narrow ? { foot: actions } : { aside: actions }),
});

function PurchaseGroup({
  title,
  purchases,
  ...events
}: RowEvents & {
  title: string;
  purchases: UnfinishedPurchaseDto[];
}) {
  // 3-A12-06: three buttons beside her name need a wider page than 1024.
  const narrow = useMediaQuery("(max-width: 1179px)");
  if (purchases.length === 0) return null;
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="mt-1.5 tipo-titulo-seccion">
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
            <PurchaseActions purchase={purchase} {...events} />,
          )
        }
      />
    </section>
  );
}

const noticeWords: Record<Notice["kind"], (name: string) => string> = {
  closed: (name) => `Cerraste la compra de ${name}. Ya puedes cobrarle.`,
  marked: (name) => `Marcaste a ${firstNameOf(name)} como contactada.`,
  "not-undone": () => "No pudimos deshacer el contacto.",
  unmarked: (name) => `No pudimos marcar a ${name}. Inténtalo de nuevo.`,
  gone: () => "Ya no está en la lista.",
};

function PurchaseNotice({
  notice,
  onUndo,
}: {
  notice: Notice;
  onUndo: (name: string, purchaseIntentId: string) => void;
}) {
  const words = noticeWords[notice.kind](notice.name);
  switch (notice.kind) {
    case "unmarked":
      return <InlineError>{words}</InlineError>;
    case "not-undone":
      return (
        <InlineError>
          <span className="flex items-center gap-2.5">
            <span className="min-w-0 flex-1">{words}</span>
            <TextLink
              danger
              className="-my-3 shrink-0 px-1.5"
              onClick={() => onUndo(notice.name, notice.purchaseIntentId)}
            >
              Reintentar
            </TextLink>
          </span>
        </InlineError>
      );
    case "marked":
      return (
        // Each one marked draws a new notice: the last one hid by itself.
        <PageNotice
          key={notice.purchaseIntentId}
          action={{
            label: "Deshacer",
            onClick: () => onUndo(notice.name, notice.purchaseIntentId),
          }}
        >
          {words}
        </PageNotice>
      );
    default:
      return <PageNotice>{words}</PageNotice>;
  }
}

/** Who chose a plan in the app and did not send her receipt. */
export function UnfinishedPurchasesList() {
  const query = useQuery(unfinishedPurchasesQueryOptions());
  const [closing, setClosing] = useState<UnfinishedPurchaseDto | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const items = query.data?.items;
  const undoMark = useUndoPurchaseContacted();
  const undo = (name: string, purchaseIntentId: string) => {
    setNotice(null);
    undoMark
      .mutateAsync(purchaseIntentId)
      .catch((error: unknown) =>
        setNotice(
          leftTheList(error)
            ? { kind: "gone", name }
            : { kind: "not-undone", name, purchaseIntentId },
        ),
      );
  };

  const events: RowEvents = {
    onClose: (purchase) => {
      setNotice(null);
      setClosing(purchase);
      setRefreshing(true);
      void query.refetch().finally(() => setRefreshing(false));
    },
    onNotice: setNotice,
  };

  return (
    <>
      {notice === null ? null : (
        <PurchaseNotice notice={notice} onUndo={undo} />
      )}
      {closing === null ? null : (
        <ClosePurchaseDialog
          purchase={
            items?.find(
              (item) => item.purchaseIntentId === closing.purchaseIntentId,
            ) ?? closing
          }
          refreshing={refreshing}
          onDismiss={() => setClosing(null)}
          onClosed={(name) => {
            setClosing(null);
            setNotice({ kind: "closed", name });
          }}
        />
      )}
      {items !== undefined ? (
        <PurchaseGroups items={items} {...events} />
      ) : query.isError ? (
        <QueryFailure
          error={query.error}
          what="las compras sin terminar"
          onRetry={() => void query.refetch()}
        />
      ) : (
        <LoadingNotice>Cargando compras sin terminar…</LoadingNotice>
      )}
    </>
  );
}

function PurchaseGroups({
  items,
  ...events
}: RowEvents & { items: UnfinishedPurchaseDto[] }) {
  if (items.length === 0) {
    return (
      <EmptyState title="Ninguna compra quedó a medias.">
        <span data-titled="">
          Aquí aparece quien empieza una compra en la app y no envía su
          comprobante.
        </span>
      </EmptyState>
    );
  }
  return (
    <>
      <NeutralNotice icon="info" still>
        Escribe una sola vez por compra. Salen de la lista cuando las contactas,
        envían su comprobante o pasan 3 días.
      </NeutralNotice>
      <PurchaseGroup
        title="Subieron la foto y falta enviarla"
        purchases={items.filter((item) => item.hasReceipt)}
        {...events}
      />
      <PurchaseGroup
        title="No subieron la foto"
        purchases={items.filter((item) => !item.hasReceipt)}
        {...events}
      />
    </>
  );
}
