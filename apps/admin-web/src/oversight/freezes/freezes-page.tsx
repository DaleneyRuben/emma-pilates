import { Facts } from "../../components/ui/facts";
import type { FreezeReviewDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { CatalogPage } from "../../catalog/catalog-page";
import {
  segmentClass,
  segmentCurrentClass,
  segmentedBarClass,
} from "../../components/ui/segmented";
import { cn } from "../../lib/cn";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import {
  decidedFreezesQueryOptions,
  requestedFreezesQueryOptions,
} from "./freeze-queries";
import { FreezeReviewPanel } from "./freeze-review-panel";
import {
  decidedFreezeCard,
  freezeColumns,
  opensFile,
  pendingFreezeCard,
} from "./freeze-rows";

type FreezeView = "pending" | "decided";

/** The page's two views, the pending one with its count (345). */
function Views({
  view,
  pending,
  onChange,
}: {
  view: FreezeView;
  pending: number | undefined;
  onChange: (view: FreezeView) => void;
}) {
  const options = [
    {
      value: "pending",
      label: pending === undefined ? "Por decidir" : `Por decidir · ${pending}`,
    },
    { value: "decided", label: "Decididas" },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Pausas"
      className={cn(segmentedBarClass, "md:w-[300px]")}
    >
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === view}
          onClick={() => onChange(value)}
          className={cn(segmentClass, value === view && segmentCurrentClass)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const listProps = {
  title: "Pausas",
  loadingMessage: "Cargando pausas…",
  what: "las pausas",
  search: { page: 1, pageSize: 40 },
  onPageChange: () => undefined,
  columns: () => freezeColumns,
  rows: true,
};

function PendingFreezes({ filter }: { filter: ReactNode }) {
  const narrow = useIsNarrowViewport();
  const query = useQuery(requestedFreezesQueryOptions());
  return (
    <CatalogPage<FreezeReviewDto>
      {...listProps}
      emptyMessage="No hay solicitudes pendientes."
      filter={filter}
      query={query}
      card={pendingFreezeCard}
      beside
      detailWidth={440}
      panelTitles={{
        create: "Pausa",
        // RW-clientas-revisar-congelamiento-cel: what the page is for, then who.
        edit: (freeze) =>
          narrow ? "Revisar pausa" : `${freeze.clientName} · pausa`,
      }}
      detailHead={() => ({ line: "Solicitud de la clienta" })}
      panelDescription={(freeze) => (
        <>
          {narrow ? (
            <span className="block tipo-titulo-seccion">
              <Facts>{`${freeze.clientName} · pausa`}</Facts>
            </span>
          ) : null}
          Solicitud de la clienta
        </>
      )}
      renderForm={(freeze, done) =>
        freeze === undefined ? null : (
          <FreezeReviewPanel freeze={freeze} onDone={done} />
        )
      }
    />
  );
}

function DecidedFreezes({ filter }: { filter: ReactNode }) {
  const query = useQuery(decidedFreezesQueryOptions());
  const navigate = useNavigate();
  const openFile = ({ clientId, clientName }: FreezeReviewDto) =>
    void navigate({
      to: "/clientas",
      search: { q: clientName, cliente: clientId },
    });
  return (
    <CatalogPage<FreezeReviewDto>
      {...listProps}
      emptyMessage="Todavía no hay pausas decididas."
      filter={filter}
      query={query}
      card={(freeze) => decidedFreezeCard(freeze, openFile)}
      canOpen={opensFile}
      onTap={(freeze) => {
        openFile(freeze);
        return true;
      }}
      renderForm={() => null}
    />
  );
}

// Findings 52/53: the pending requests show what approving does to the plan
// end; «Decididas» keeps what was decided as history, with the pauses given
// for a Client's health (347). FIX-091 (W16 A + B): each pending one is
// decided in its review panel.
export function FreezesPage() {
  const [view, setView] = useState<FreezeView>("pending");
  const pending = useQuery(requestedFreezesQueryOptions());
  const filter = (
    <Views view={view} pending={pending.data?.totalItems} onChange={setView} />
  );

  return view === "pending" ? (
    <PendingFreezes filter={filter} />
  ) : (
    <DecidedFreezes filter={filter} />
  );
}
