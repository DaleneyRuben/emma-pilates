import { Facts } from "../../components/ui/facts";
import {
  firstClassMessage,
  type FirstClassItemDto,
  type FirstClassMonthDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { EmptyState } from "../../components/ui/empty-state";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { StatTile, StatTiles } from "../../components/ui/stat-tile";
import { boliviaMonth, monthName } from "../../lib/bolivia-time";
import type { ContactTarget } from "../contact-alerts/contact-actions";
import { ContactRows } from "../contact-alerts/contact-rows";
import { firstClassLine } from "./first-class-copy";
import { firstClassQueryOptions } from "./first-class-queries";

function FirstClassMonth({ month }: { month: FirstClassMonthDto }) {
  const figures = [
    ["Vinieron", month.came, "por primera vez este mes"],
    ["Compraron", month.bought, "su primer plan"],
    ["Sin plan", month.withoutPlan, "todavía"],
  ] as const;
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="mt-1.5 tipo-titulo-seccion">
        {`Primeras clases de ${monthName(boliviaMonth())}`}
      </h2>
      <StatTiles className="grid-cols-3 gap-2">
        {figures.map(([label, figure, line]) => (
          <StatTile
            key={label}
            label={label}
            figure={String(figure)}
            line={<span className="max-md:hidden">{line}</span>}
          />
        ))}
      </StatTiles>
    </section>
  );
}

function FirstClassGroup({
  title,
  people,
  onLog,
}: {
  title: string;
  people: FirstClassItemDto[];
  onLog: (person: ContactTarget) => void;
}) {
  if (people.length === 0) return null;
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="mt-1.5 tipo-titulo-seccion">
        <Facts>{`${title} · ${people.length}`}</Facts>
      </h2>
      <ContactRows
        people={people}
        lines={(person) => [firstClassLine(person)]}
        message={(person) => firstClassMessage(person)}
        onLog={onLog}
      />
    </section>
  );
}

/** Who missed her first class, and who came and has not bought a Plan. */
export function FirstClassList({
  onLog,
}: {
  onLog: (person: ContactTarget) => void;
}) {
  const query = useQuery(firstClassQueryOptions());
  const list = query.data;
  if (list === undefined) {
    return query.isError ? (
      <QueryFailure
        error={query.error}
        what="la lista"
        onRetry={() => void query.refetch()}
      />
    ) : (
      <LoadingNotice>Cargando la lista…</LoadingNotice>
    );
  }
  if (list.totalItems === 0) {
    return (
      <>
        <FirstClassMonth month={list.month} />
        <EmptyState title="Nadie para contactar por ahora.">
          <span data-titled="">
            Aquí aparece quien faltó a su primera clase o vino y no compró un
            plan.
          </span>
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <NeutralNotice icon="info" still>
        Salen de la lista cuando las contactas o compran un plan.
      </NeutralNotice>
      <FirstClassMonth month={list.month} />
      <FirstClassGroup
        title="Faltaron a su primera clase"
        people={list.missed}
        onLog={onLog}
      />
      <FirstClassGroup
        title="Vinieron y no compraron un plan"
        people={list.came}
        onLog={onLog}
      />
    </>
  );
}
