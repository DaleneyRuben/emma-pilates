import type { ContactAlertItemDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState, type ReactNode } from "react";
import { PageHeader } from "../../components/page/page-header";
import { PageNotice } from "../../components/page/page-notice";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { DataTable } from "../../components/table/data-table";
import type { RowCard } from "../../components/table/list-row";
import { ClientPhoto } from "../../components/client-photo";
import { FilterChips } from "../../components/ui/filter-chips";
import { EmptyState } from "../../components/ui/empty-state";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { InlineError } from "../../components/ui/inline-error";
import { ContactAlertActions } from "./contact-alert-actions";
import {
  clientas,
  contactAlertReasons,
  startedOnLabel,
} from "./contact-alert-copy";
import { contactAlertListQueryOptions } from "./contact-alert-queries";
import { ClientPhone } from "../clients/client-phone";
import { personasNuevas } from "../first-class/first-class-copy";
import { FirstClassList } from "../first-class/first-class-list";
import { firstClassQueryOptions } from "../first-class/first-class-queries";
import { compras } from "../unfinished-purchases/unfinished-purchase-copy";
import { unfinishedPurchasesQueryOptions } from "../unfinished-purchases/unfinished-purchase-queries";
import { UnfinishedPurchasesList } from "../unfinished-purchases/unfinished-purchases-list";

function EmptyList() {
  return (
    <EmptyState title="Nadie para contactar por ahora.">
      <span data-titled="">
        Aquí aparecen las clientas nuevas que dejan de reservar o toman pocas
        clases en sus primeros 90 días.
      </span>
    </EmptyState>
  );
}

/** The rows are drawn by `alertCard` at every width (345). */
const alertColumns: ColumnDef<ContactAlertItemDto>[] = [
  { accessorKey: "name", header: "Clienta" },
];

const alertCard = (
  item: ContactAlertItemDto,
  narrow: boolean,
  actions: ReactNode,
): RowCard => ({
  avatar: <ClientPhoto name={item.name} photo={item.photo} size={40} />,
  title: item.name,
  lines: [
    ...item.reasons.map((reason, index) =>
      index === item.reasons.length - 1
        ? `${contactAlertReasons[reason]} · empezó el ${startedOnLabel(item.startedOn)}`
        : contactAlertReasons[reason],
    ),
    <ClientPhone key="phone" phone={item.phone} />,
  ],
  ...(narrow ? { foot: actions } : { aside: actions }),
});

type Notice =
  { kind: "success"; name: string } | { kind: "error"; name: string };

function FollowUpList() {
  const query = useQuery(contactAlertListQueryOptions());
  const narrow = useIsNarrowViewport();
  const [notice, setNotice] = useState<Notice | null>(null);
  const items = query.data?.items ?? [];

  return (
    <>
      <NeutralNotice icon="info" still>
        Salen solas de la lista cuando reservan una clase.
      </NeutralNotice>
      {notice?.kind === "success" ? (
        <PageNotice>{`Marcaste a ${notice.name} como contactada.`}</PageNotice>
      ) : null}
      {notice?.kind === "error" ? (
        <InlineError>
          {`No pudimos marcar a ${notice.name}. Inténtalo de nuevo.`}
        </InlineError>
      ) : null}
      {query.isPending ? (
        <LoadingNotice>Cargando clientas…</LoadingNotice>
      ) : query.isError ? (
        <QueryFailure
          error={query.error}
          what="la lista"
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyList />
      ) : (
        <DataTable
          columns={alertColumns}
          rows={items}
          rowId={(item) => item.clientId}
          asRows
          card={(item) =>
            alertCard(
              item,
              narrow,
              <ContactAlertActions
                item={item}
                onMarked={(name) => setNotice({ kind: "success", name })}
                onFailed={(name) => setNotice({ kind: "error", name })}
              />,
            )
          }
        />
      )}
    </>
  );
}

/** «Seguimiento», «Compras sin terminar» and «Primera clase», each with its own rules. */
export function ContactAlertsPage() {
  const [view, setView] = useState<"first-class" | "purchases" | undefined>(
    undefined,
  );
  const followUp = useQuery(contactAlertListQueryOptions()).data?.totalItems;
  const purchases = useQuery(unfinishedPurchasesQueryOptions()).data
    ?.totalItems;
  const firstClass = useQuery(firstClassQueryOptions()).data?.totalItems;
  const shown = {
    "first-class": {
      count: firstClass,
      words: personasNuevas,
      list: <FirstClassList />,
    },
    purchases: {
      count: purchases,
      words: compras,
      list: <UnfinishedPurchasesList />,
    },
    "follow-up": {
      count: followUp,
      words: (count: number) =>
        `${clientas(count)} · seguimiento de sus primeros 90 días`,
      list: <FollowUpList />,
    },
  }[view ?? "follow-up"];

  return (
    <article className="flex flex-col gap-3 md:gap-5">
      <PageHeader
        title="Para contactar"
        subtitle={
          shown.count === undefined ? undefined : shown.words(shown.count)
        }
      />
      <FilterChips
        label="Qué lista ver"
        value={view}
        options={[
          { value: undefined, label: "Seguimiento", count: followUp },
          {
            value: "purchases",
            label: "Compras sin terminar",
            count: purchases,
          },
          { value: "first-class", label: "Primera clase", count: firstClass },
        ]}
        onChange={setView}
      />
      {shown.list}
    </article>
  );
}
