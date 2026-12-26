import {
  contactLoggedTitle,
  type LogClientContactDtoOutcome,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { PageHeader } from "../../components/page/page-header";
import { PageNotice } from "../../components/page/page-notice";
import { FilterChips } from "../../components/ui/filter-chips";
import { boliviaToday } from "../../lib/bolivia-time";
import { personasNuevas } from "../first-class/first-class-copy";
import { FirstClassList } from "../first-class/first-class-list";
import { firstClassQueryOptions } from "../first-class/first-class-queries";
import { endWithin30Days } from "../plans-ending/plans-ending-copy";
import { PlansEndingList } from "../plans-ending/plans-ending-list";
import { plansEndingQueryOptions } from "../plans-ending/plans-ending-queries";
import { compras } from "../unfinished-purchases/unfinished-purchase-copy";
import { unfinishedPurchasesQueryOptions } from "../unfinished-purchases/unfinished-purchase-queries";
import { UnfinishedPurchasesList } from "../unfinished-purchases/unfinished-purchases-list";
import type { ContactTarget } from "./contact-actions";
import { clientas } from "./contact-alert-copy";
import { contactAlertListQueryOptions } from "./contact-alert-queries";
import { FollowUpList } from "./follow-up-list";
import { LogContactPanel } from "./log-contact-panel";

type View = "first-class" | "plans-ending" | "purchases";

/**
 * «Seguimiento», «Compras sin terminar» and «Primera clase» are for today, one
 * list per person; «Por vencer» looks ahead, so the menu does not count it.
 */
export function ContactAlertsPage() {
  const [view, setView] = useState<View | undefined>(undefined);
  const [logging, setLogging] = useState<ContactTarget | null>(null);
  const [logged, setLogged] = useState<LogClientContactDtoOutcome | null>(null);
  const followUp = useQuery(contactAlertListQueryOptions()).data?.totalItems;
  const purchases = useQuery(unfinishedPurchasesQueryOptions()).data
    ?.totalItems;
  const firstClass = useQuery(firstClassQueryOptions()).data?.totalItems;
  const plans = useQuery(plansEndingQueryOptions()).data;
  const startLog = (person: ContactTarget) => {
    setLogged(null);
    setLogging(person);
  };
  const shown: { subtitle: string | undefined; list: ReactNode } = {
    "first-class": {
      subtitle:
        firstClass === undefined ? undefined : personasNuevas(firstClass),
      list: <FirstClassList onLog={startLog} />,
    },
    "plans-ending": {
      subtitle:
        plans === undefined
          ? undefined
          : endWithin30Days(plans.items, boliviaToday()),
      list: <PlansEndingList onLog={startLog} />,
    },
    purchases: {
      subtitle: purchases === undefined ? undefined : compras(purchases),
      list: <UnfinishedPurchasesList />,
    },
    "follow-up": {
      subtitle: followUp === undefined ? undefined : clientas(followUp),
      list: <FollowUpList onLog={startLog} />,
    },
  }[view ?? "follow-up"];

  return (
    <article className="flex flex-col gap-3 md:gap-5">
      <PageHeader title="Para contactar" subtitle={shown.subtitle} />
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
          {
            value: "plans-ending",
            label: "Por vencer",
            count: plans?.totalItems,
          },
        ]}
        onChange={setView}
      />
      {logged === null ? null : (
        <PageNotice>{contactLoggedTitle(logged)}</PageNotice>
      )}
      {shown.list}
      <LogContactPanel
        person={logging}
        onClose={() => setLogging(null)}
        onLogged={(outcome, person) => {
          // Somebody else's note may be open by the time this one is saved.
          setLogging((open) =>
            open?.clientId === person.clientId ? null : open,
          );
          setLogged(outcome);
        }}
      />
    </article>
  );
}
