import type {
  FirstClassItemDto,
  FirstClassMonthDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ClientPhoto } from "../../components/client-photo";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { DataTable } from "../../components/table/data-table";
import { EmptyState } from "../../components/ui/empty-state";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { StatTile, StatTiles } from "../../components/ui/stat-tile";
import { boliviaMonth, monthName } from "../../lib/bolivia-time";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { ClientPhone } from "../clients/client-phone";
import { FirstClassActions } from "./first-class-actions";
import { firstClassLine } from "./first-class-copy";
import { firstClassQueryOptions } from "./first-class-queries";

/** The rows are drawn by `card` at every width. */
const columns: ColumnDef<FirstClassItemDto>[] = [
  { accessorKey: "name", header: "Clienta" },
];

function FirstClassMonth({ month }: { month: FirstClassMonthDto }) {
  const figures = [
    ["Vinieron", month.came, "por primera vez este mes"],
    ["Compraron", month.bought, "su primer plan"],
    ["Sin plan", month.withoutPlan, "todavía"],
  ] as const;
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="mt-1.5 tipo-titulo-bloque">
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
}: {
  title: string;
  people: FirstClassItemDto[];
}) {
  const narrow = useIsNarrowViewport();
  if (people.length === 0) return null;
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="mt-1.5 tipo-titulo-bloque">
        {`${title} · ${people.length}`}
      </h2>
      <DataTable
        columns={columns}
        rows={people}
        rowId={(person) => person.clientId}
        asRows
        card={(person) => {
          const actions = <FirstClassActions person={person} />;
          return {
            avatar: (
              <ClientPhoto name={person.name} photo={person.photo} size={40} />
            ),
            title: person.name,
            lines: [
              firstClassLine(person),
              <ClientPhone key="phone" phone={person.phone} />,
            ],
            ...(narrow ? { foot: actions } : { aside: actions }),
          };
        }}
      />
    </section>
  );
}

/** Who missed her first class, and who came and has not bought a Plan. */
export function FirstClassList() {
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
      />
      <FirstClassGroup
        title="Vinieron y no compraron un plan"
        people={list.came}
      />
    </>
  );
}
