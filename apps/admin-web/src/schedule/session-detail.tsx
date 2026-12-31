import type {
  AdministratorSessionAvailabilityDto,
  SessionCancellationDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { PageNotice } from "../components/page/page-notice";
import { SidePanelBody } from "../components/panel/side-panel";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { useEquipmentFlag } from "./equipment-flag-data";
import { EquipmentFlagNote } from "./equipment-flags";
import { branchSchedulesQueryOptions } from "./schedule-queries";
import { SeriesPauseNotice } from "./series-row";
import { SessionBookingsTab } from "./session-bookings-tab";
import { SessionEditTab } from "./session-edit-tab";
import { sessionRosterQueryOptions } from "./session-roster-queries";
import { hasStarted, seatsTaken } from "./session-seats";
import { SessionSeriesTab } from "./session-series-tab";
import { SessionTabPanel, SessionTabs, type SessionTab } from "./session-tabs";

type Session = AdministratorSessionAvailabilityDto;

// WEB-039, FIX-091 (W1, Editar clase A): the class panel. What concerns the
// whole class (a notice, missing Equipment, a paused series) sits on top;
// below, the tabs Reservas (who booked and who waits, and booking a Client),
// Editar (this class alone, and cancelling it) and Serie semanal (the rest of
// a weekly series, pausing and ending it; absent for a one-off class). A past
// class stays read-only: its bookings alone, with no tabs.
export function SessionDetail({
  session,
  branchId,
  notice,
  onBook,
  onDone,
  onUnreached,
}: {
  session: Session;
  branchId: string;
  notice: string | null;
  onBook: () => void;
  onDone: (notice: string | null) => void;
  onUnreached: (result: SessionCancellationDto) => void;
}) {
  const idBase = useId();
  const [tab, setTab] = useState<SessionTab>("reservas");
  const roster = useQuery(sessionRosterQueryOptions(session.id));
  const schedules = useQuery({
    ...branchSchedulesQueryOptions(branchId),
    enabled: session.sessionScheduleId !== null,
  });
  const schedule = schedules.data?.find(
    (candidate) => candidate.id === session.sessionScheduleId,
  );
  const past = hasStarted(session);
  const flag = useEquipmentFlag(session.id);
  const booked = roster.data?.bookings.length ?? session.bookedCount;
  const full =
    seatsTaken(session, roster.data?.bookings.length) >= session.capacity;
  const tabs: { value: SessionTab; label: string }[] = [
    { value: "reservas", label: `Reservas · ${booked}` },
    { value: "editar", label: "Editar" },
    ...(session.sessionScheduleId === null
      ? []
      : [{ value: "serie" as const, label: "Serie semanal" }]),
  ];

  const bookings = (
    <SessionBookingsTab
      roster={roster}
      sessionId={session.id}
      startsAt={session.startsAt}
      branchId={branchId}
      full={full}
      past={past}
      onBook={onBook}
    />
  );

  return (
    <SidePanelBody>
      {notice === null ? null : <PageNotice>{notice}</PageNotice>}
      {schedule === undefined || past ? null : (
        <SeriesPauseNotice schedule={schedule} />
      )}
      {flag === undefined ? null : <EquipmentFlagNote flag={flag} />}
      {past ? (
        <>
          <NeutralNotice icon="clock" still>
            Clase pasada: solo lectura.
          </NeutralNotice>
          {bookings}
        </>
      ) : (
        <>
          <SessionTabs
            tabs={tabs}
            value={tab}
            onChange={setTab}
            idBase={idBase}
          />
          <SessionTabPanel tab={tab} idBase={idBase}>
            {tab === "reservas" ? bookings : null}
            {tab === "editar" ? (
              <SessionEditTab
                session={session}
                branchId={branchId}
                onDone={onDone}
                onUnreached={onUnreached}
              />
            ) : null}
            {tab === "serie" ? (
              <SessionSeriesTab
                session={session}
                branchId={branchId}
                onDone={onDone}
              />
            ) : null}
          </SessionTabPanel>
        </>
      )}
    </SidePanelBody>
  );
}
