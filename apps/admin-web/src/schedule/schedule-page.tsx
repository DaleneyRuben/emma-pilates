import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { sectionNameOf } from "../app/navigation";
import { isForbidden } from "../components/page/is-forbidden";
import { NoBranchPage } from "../components/page/no-branch-page";
import { PageHeader } from "../components/page/page-header";
import { PageNotice } from "../components/page/page-notice";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/ui/empty-state";
import { WeekStepper } from "../components/table/week-stepper";
import { addDays, boliviaToday, weekStartOf } from "../lib/bolivia-time";
import type { Branch } from "../shell/branch/branch-context";
import { useBranchSelection } from "../shell/branch/use-branch-selection";
import { useIsNarrowViewport } from "../shell/use-media-query";
import { DayList } from "./day-list";
import {
  EquipmentFlagsContext,
  weekFlagsQueryOptions,
} from "./equipment-flag-data";
import { EquipmentFlagsNotice } from "./equipment-flags";
import { weekSessionLimit, weekSessionsQueryOptions } from "./schedule-queries";
import type { ScheduleSearch } from "./schedule-search";
import { SessionPanel, type SessionPanelState } from "./session-panel";
import { WeekGrid } from "./week-grid";
import { Link } from "@tanstack/react-router";
import { TextLink } from "../components/ui/text-link";
import { useAdminRole } from "../session/admin-role";

type Session = AdministratorSessionAvailabilityDto;
const sessionCount = (count: number) =>
  count === 1 ? "1 clase esta semana" : `${count} clases esta semana`;

const standingCount = (sessions: readonly Session[]) =>
  sessions.filter((session) => (session.cancellation ?? null) === null).length;

// FIX-042: the week's cancelled classes are counted apart from the rest.
const weekCount = (sessions: readonly Session[]) => {
  const cancelled = sessions.filter(
    (session) => (session.cancellation ?? null) !== null,
  ).length;
  const standing = sessionCount(sessions.length - cancelled);
  if (cancelled === 0) return standing;
  return `${standing} · ${cancelled === 1 ? "1 cancelada" : `${cancelled} canceladas`}`;
};

// AW02: the selected Branch's week in Bolivia time (ADR-0057). Sessions,
// not schedules, are drawn: a weekly schedule shows up through the Sessions
// it has materialized up to 30 days ahead (ADR-0059).
function BranchSchedule({
  branch,
  search,
  onWeekChange,
}: {
  branch: Branch;
  search: ScheduleSearch;
  onWeekChange: (week: string) => void;
}) {
  const today = boliviaToday();
  const monday = weekStartOf(search.week ?? today);
  const narrow = useIsNarrowViewport();
  const [panel, setPanel] = useState<SessionPanelState>({ mode: "closed" });
  const [notice, setNotice] = useState<string | null>(
    search.aviso === "sin-acceso" ? noAccessNotice(search.seccion) : null,
  );
  const [day, setDay] = useState<string | null>(null);
  const sessions = useQuery(
    weekSessionsQueryOptions(branch.id, monday, { includeCancelled: true }),
  );
  // BKO-004: a failed read only hides the flags; the week stays usable.
  const flags = useQuery(weekFlagsQueryOptions(branch.id, monday));
  const flagged = useMemo(
    () => new Map((flags.data ?? []).map((flag) => [flag.sessionId, flag])),
    [flags.data],
  );

  const shownDay =
    day !== null && day >= monday && day < addDays(monday, 7)
      ? day
      : today >= monday && today < addDays(monday, 7)
        ? today
        : monday;
  const openSession = (session: Session) => {
    setNotice(null);
    setPanel({ mode: "edit", session });
  };
  const count = sessions.data?.length ?? 0;

  return (
    <EquipmentFlagsContext.Provider value={flagged}>
      <article className="flex flex-col gap-5">
        <PageHeader
          title="Horario"
          subtitle={
            sessions.isSuccess
              ? `Sucursal ${branch.name} · sala única · ${weekCount(sessions.data)}`
              : `Sucursal ${branch.name} · sala única`
          }
          actions={
            isForbidden(sessions.error) ? undefined : (
              <Button
                onClick={() => {
                  setNotice(null);
                  setPanel({ mode: "create" });
                }}
              >
                <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
                Nueva clase
              </Button>
            )
          }
        />
        {/* FIX-084 (Horario A): the Equipment shortage is one quiet line
          beside the week, not a banner over it. */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <WeekStepper monday={monday} today={today} onChange={onWeekChange} />
          {sessions.isSuccess ? (
            <EquipmentFlagsNotice flags={flags.data ?? []} />
          ) : null}
        </div>
        {notice === null ? null : <PageNotice>{notice}</PageNotice>}
        {sessions.isPending ? (
          <LoadingNotice>Cargando el horario…</LoadingNotice>
        ) : sessions.isError ? (
          <QueryFailure
            error={sessions.error}
            what="el horario"
            onRetry={() => void sessions.refetch()}
          />
        ) : (
          <>
            {standingCount(sessions.data) === 0 ? (
              <EmptyState className="py-5">
                No hay clases programadas esta semana.
              </EmptyState>
            ) : null}
            {count >= weekSessionLimit ? (
              <p className="self-start rounded-tarjeta bg-superficie px-[18px] py-3 tipo-secundario text-texto shadow-tarjeta">
                Se muestran las primeras {weekSessionLimit} clases de la semana.
              </p>
            ) : null}
            {narrow ? (
              <DayList
                monday={monday}
                today={today}
                day={shownDay}
                onDayChange={setDay}
                sessions={sessions.data}
                onOpen={openSession}
              />
            ) : (
              <>
                <WeekGrid
                  key={monday}
                  monday={monday}
                  today={today}
                  sessions={sessions.data}
                  onOpen={openSession}
                  onCreate={(start) => {
                    setNotice(null);
                    setPanel({ mode: "create", start });
                  }}
                />
                {standingCount(sessions.data) < sessions.data.length ? (
                  <p className="self-start rounded-tarjeta bg-superficie px-[18px] py-3 tipo-secundario text-texto shadow-tarjeta">
                    Las canceladas quedan como una línea fina.
                  </p>
                ) : null}
              </>
            )}
          </>
        )}
        <SessionPanel
          state={panel}
          branch={branch}
          onClose={() => setPanel({ mode: "closed" })}
          onDone={(message) => {
            setPanel({ mode: "closed" });
            setNotice(message);
          }}
        />
      </article>
    </EquipmentFlagsContext.Provider>
  );
}

// The week's placeholder keeps the previous week on screen while the next
// one loads, so the page is remounted per Branch: a Branch switch starts
// from its loading line, like every other Branch-scoped page.
// FIX-090: the notice names the section she tried to open.
const noAccessNotice = (path: string | undefined): string => {
  const name = path === undefined ? undefined : sectionNameOf(path);
  return name === undefined
    ? "Esa sección es solo para administración."
    : `«${name}» es solo para administración.`;
};

export function SchedulePage({
  search,
  onWeekChange,
}: {
  search: ScheduleSearch;
  onWeekChange: (week: string) => void;
}) {
  const { selectedBranch, status } = useBranchSelection();
  const role = useAdminRole();
  if (selectedBranch === undefined) {
    return (
      <NoBranchPage
        title="Horario"
        pending={status === "pending"}
        loadingMessage="Cargando el horario…"
        emptyMessage="Todavía no hay sucursales activas. Crea una en Sucursales para armar su horario."
        emptyTitle="Sin sucursal"
        // RW-horario-sin-sucursales (owner 2026-12-17): the Administrator,
        // who alone creates Branches, goes straight to Sucursales.
        emptyAction={
          role === "administrator" ? (
            <TextLink asChild>
              <Link to="/ajustes/sucursales">Ir a Sucursales</Link>
            </TextLink>
          ) : undefined
        }
      />
    );
  }
  return (
    <BranchSchedule
      key={selectedBranch.id}
      branch={selectedBranch}
      search={search}
      onWeekChange={onWeekChange}
    />
  );
}
