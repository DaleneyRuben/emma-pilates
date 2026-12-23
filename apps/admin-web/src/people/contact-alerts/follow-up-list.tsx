import {
  contactAlertMessage,
  contactRowLine,
  sortContactAlerts,
  type ContactAlertItemDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { EmptyState } from "../../components/ui/empty-state";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { contactAlertListQueryOptions } from "./contact-alert-queries";
import { ContactRows } from "./contact-rows";
import type { ContactTarget } from "./contact-actions";

/** «Seguimiento»: her most urgent reason, in the Staff app's order. */
export function FollowUpList({
  onLog,
}: {
  onLog: (person: ContactTarget) => void;
}) {
  const query = useQuery(contactAlertListQueryOptions());
  if (query.isPending) {
    return <LoadingNotice>Cargando clientas…</LoadingNotice>;
  }
  if (query.isError) {
    return (
      <QueryFailure
        error={query.error}
        what="la lista"
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (query.data.items.length === 0) {
    return (
      <EmptyState title="Nadie para contactar por ahora.">
        <span data-titled="">
          Aquí aparecen las clientas nuevas que dejan de reservar o toman pocas
          clases en sus primeros 90 días.
        </span>
      </EmptyState>
    );
  }
  return (
    <>
      <NeutralNotice icon="info" still>
        Salen de la lista cuando reservan, renuevan o anotas el contacto.
      </NeutralNotice>
      <ContactRows<ContactAlertItemDto>
        people={sortContactAlerts(query.data.items)}
        lines={(item) => [
          contactRowLine(item),
          ...(item.promotionsRefused === true ? ["No quiere promociones"] : []),
        ]}
        message={contactAlertMessage}
        onLog={onLog}
      />
    </>
  );
}
