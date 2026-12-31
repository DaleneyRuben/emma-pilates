import type {
  AdministratorSessionAvailabilityDto,
  SessionCancellationDto,
  UnreachedClientDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { CalendarX, Plus } from "../components/ui/icons";
import { useMemo, useState } from "react";
import { sectionNameOf } from "../app/navigation";
import { isForbidden } from "../components/page/is-forbidden";
import { NoBranchPage } from "../components/page/no-branch-page";
import { PageHeader } from "../components/page/page-header";
import { PageNotice } from "../components/page/page-notice";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { Button } from "../components/ui/button";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { cn } from "../lib/cn";
import { EmptyState } from "../components/ui/empty-state";
import { WeekStepper } from "../components/table/week-stepper";
import { addDays, boliviaToday, weekStartOf } from "../lib/bolivia-time";
import type { Branch } from "../shell/branch/branch-context";
import { useBranchSelection } from "../shell/branch/use-branch-selection";
import { useIsNarrowViewport, useMediaQuery } from "../shell/use-media-query";
import { BookingAnnouncementBand } from "./booking-announcement-band";
import { CloseDaysPanel } from "./close-days-panel";
import { DayList } from "./day-list";
import {
  EquipmentFlagsContext,
  weekFlagsQueryOptions,
} from "./equipment-flag-data";
import { EquipmentFlagsNotice } from "./equipment-flags";
import { weekSessionLimit, weekSessionsQueryOptions } from "./schedule-queries";
import type { ScheduleSearch } from "./schedule-search";
import {
  CreateSessionPanel,
  SessionPanel,
  type SessionPanelState,
} from "./session-panel";
import { PausedSeriesNotice } from "./paused-series-notice";
import { useReturnFocus } from "./use-return-focus";
import type { SessionStart } from "./session-create-form";
import { TypeKey } from "./type-key";
import { WeekGrid } from "./week-grid";
import { Link } from "@tanstack/react-router";
import { useAdminRole } from "../session/admin-role";

type Session = AdministratorSessionAvailabilityDto;

// The seven days, with their class types whole, and the 420 px column fit
// side by side from here on (3-A12-02).
const tightWeekQuery = "(max-width: 1439px)";

/** Seven days with no room for a whole name (4A). */
const tabletWeekQuery = "(max-width: 1279px)";

const sessionCount = (count: number) =>
  count === 1 ? "1 clase esta semana" : `${count} clases esta semana`;

// FIX-042: the week's cancelled classes are counted apart from the rest.
const weekCount = (sessions: readonly Session[]) => {
  const cancelled = sessions.filter(
    (session) => (session.cancellation ?? null) !== null,
  ).length;
  const standing = sessionCount(sessions.length - cancelled);
  if (cancelled === 0) return standing;
  return `${standing} · ${cancelled === 1 ? "1 cancelada" : `${cancelled} canceladas`}`;
};

// 345, P2: one solid button at a time. While the open class has its own
// («Guardar», «Confirmar la reserva»), the page's steps back to an outline.
const yieldingClass =
  "group-has-[[data-presentation=detail-column]_[data-solid]]/semana:border-[1.5px] group-has-[[data-presentation=detail-column]_[data-solid]]/semana:border-texto group-has-[[data-presentation=detail-column]_[data-solid]]/semana:bg-superficie group-has-[[data-presentation=detail-column]_[data-solid]]/semana:text-texto";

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
  const refusal =
    search.aviso === "sin-acceso" ? noAccessNotice(search.seccion) : null;
  const [notice, setNotice] = useState<string | null>(refusal);
  const [day, setDay] = useState<string | null>(null);
  const mayCloseDays = useAdminRole() === "administrator";
  const [closingDays, setClosingDays] = useState(false);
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
  const beside = !useMediaQuery(tightWeekQuery);
  const tablet = useMediaQuery(tabletWeekQuery);
  // Where the open class goes beside the week; it is drawn once, below, so
  // a narrower window moves it over the week with what was typed (3-A12-03).
  const [column, setColumn] = useState<HTMLElement | null>(null);
  // Idea 7: whom to write to about each class cancelled on this visit. The
  // server says it once, so opening the class again still shows them.
  const [unreached, setUnreached] = useState<
    ReadonlyMap<string, readonly UnreachedClientDto[]>
  >(new Map());
  const chosen = panel.mode === "edit" ? panel.session : undefined;
  const current = sessions.data?.find(({ id }) => id === chosen?.id);
  // A class cancelled here is the week's own once the week is read again;
  // any other keeps what it opened with, except who is in it (W1.5).
  const opened =
    chosen === undefined || current === undefined
      ? chosen
      : unreached.has(chosen.id)
        ? current.cancellation == null
          ? chosen
          : current
        : {
            ...chosen,
            bookedCount: current.bookedCount,
            waitlistCount: current.waitlistCount,
          };
  const close = () => setPanel({ mode: "closed" });
  const done = (message: string | null) => {
    close();
    setNotice(message);
  };
  const writeTo = (session: Session, result: SessionCancellationDto) => {
    setUnreached((known) =>
      new Map(known).set(session.id, result.unreachedClients),
    );
    setPanel({
      mode: "edit",
      session: {
        ...session,
        cancellation: {
          cause: "studio",
          cancelledAt: new Date().toISOString(),
          bookedCount: result.affectedBookings,
        },
      },
    });
  };
  useReturnFocus(beside ? opened?.id : undefined);
  const create = (start?: SessionStart) => {
    setNotice(null);
    setPanel({ mode: "create", start });
  };
  const detail =
    opened === undefined ? null : (
      <SessionPanel
        key={opened.id}
        session={opened}
        beside={beside}
        column={column}
        branch={branch}
        onClose={close}
        onDone={done}
        unreached={unreached.get(opened.id)}
        onUnreached={(result) => writeTo(opened, result)}
      />
    );
  const pausedSeries = (
    <PausedSeriesNotice branchId={branch.id} onDone={setNotice} />
  );
  const equipment = sessions.isSuccess ? (
    <EquipmentFlagsNotice flags={flags.data ?? []} />
  ) : null;
  const cut =
    count >= weekSessionLimit ? (
      <NeutralNotice icon="info" still>
        Se muestran las primeras {weekSessionLimit} clases de la semana.
      </NeutralNotice>
    ) : null;

  return (
    <EquipmentFlagsContext.Provider value={flagged}>
      <article className="group/semana flex flex-col gap-3 md:gap-5">
        <PageHeader
          title="Horario"
          subtitle={
            sessions.isSuccess
              ? `Sucursal ${branch.name} · sala única · ${weekCount(sessions.data)}`
              : `Sucursal ${branch.name} · sala única`
          }
          actions={
            isForbidden(sessions.error) ? undefined : (
              <>
                {mayCloseDays ? (
                  <Button
                    variant="secondary"
                    className="border border-primario text-primario"
                    onClick={() => {
                      close();
                      setNotice(null);
                      setClosingDays(true);
                    }}
                  >
                    <CalendarX size={16} aria-hidden="true" />
                    Cerrar días
                  </Button>
                ) : null}
                <Button
                  variant={panel.mode === "create" ? "secondary" : "primary"}
                  className={yieldingClass}
                  onClick={() => create()}
                >
                  <Plus size={16} aria-hidden="true" />
                  Nueva clase
                </Button>
              </>
            )
          }
        />
        <WeekStepper
          monday={monday}
          today={today}
          onChange={onWeekChange}
          aside={count > 0 ? <TypeKey /> : undefined}
        />
        {notice === null ? null : (
          <PageNotice refused={notice === refusal}>{notice}</PageNotice>
        )}
        {narrow ? null : <BookingAnnouncementBand />}
        {sessions.isPending ? (
          <LoadingNotice>Cargando el horario…</LoadingNotice>
        ) : sessions.isError ? (
          <QueryFailure
            error={sessions.error}
            what="el horario"
            onRetry={() => void sessions.refetch()}
          />
        ) : narrow ? (
          <DayList
            monday={monday}
            today={today}
            day={shownDay}
            onDayChange={setDay}
            sessions={sessions.data}
            onOpen={openSession}
            notice={
              <>
                <BookingAnnouncementBand />
                {equipment}
                {pausedSeries}
                {cut}
              </>
            }
            emptyWeek={
              <EmptyState
                title="No hay clases programadas esta semana."
                action={
                  <Button onClick={() => create()}>
                    <Plus size={16} aria-hidden="true" />
                    Nueva clase
                  </Button>
                }
              />
            }
          />
        ) : (
          <>
            {equipment}
            {pausedSeries}
            {cut}
            <div
              className={cn(
                "grid items-start gap-5",
                beside &&
                  opened !== undefined &&
                  "grid-cols-[minmax(0,1fr)_420px]",
              )}
            >
              <WeekGrid
                key={monday}
                monday={monday}
                today={today}
                sessions={sessions.data}
                selectedId={opened?.id}
                room={
                  beside && opened !== undefined
                    ? "first"
                    : tablet
                      ? "initial"
                      : "whole"
                }
                onOpen={openSession}
                onCreate={create}
              />
              <div ref={setColumn} className="contents" />
            </div>
          </>
        )}
        {detail}
        {closingDays ? (
          <CloseDaysPanel
            branch={branch}
            onClose={() => setClosingDays(false)}
          />
        ) : null}
        <CreateSessionPanel
          state={panel}
          branch={branch}
          onClose={close}
          onDone={done}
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
            <Button
              asChild
              variant="secondary"
              size="sm"
              className="max-md:hidden"
            >
              <Link to="/ajustes/sucursales">Ir a Sucursales</Link>
            </Button>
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
