import { Facts } from "../components/ui/facts";
import { formatDateTime } from "@pilates/api-contracts";
import type {
  AdministratorSessionAvailabilityDto,
  SessionCancellationDto,
  UnreachedClientDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";

import { createPortal } from "react-dom";
import { Fragment, useContext, useState, type ReactNode } from "react";
import { PageNameContext } from "../components/page/page-name-context";
import {
  DetailColumn,
  type DetailHead,
} from "../components/panel/detail-column";
import { SidePanel } from "../components/panel/side-panel";
import { useMovableContent } from "../components/panel/use-movable-content";
import { User } from "../components/ui/icons";
import { StatusPill } from "../components/ui/status-pill";
import type { Branch } from "../shell/branch/branch-context";
import { BookClientForm } from "./book-client-form";
import { CancelledSessionView } from "./cancelled-session-view";
import { cancellationOf } from "./session-cancellation";
import { SessionCreateForm, type SessionStart } from "./session-create-form";
import { SessionDetail } from "./session-detail";
import {
  classOccupancyLine,
  classStatus,
  classTimeLine,
} from "./session-panel-title";
import { seatsTaken } from "./session-seats";
import { sessionRosterQueryOptions } from "./session-roster-queries";

type Session = AdministratorSessionAvailabilityDto;

export type SessionPanelState =
  | { mode: "closed" }
  | { mode: "create"; start?: SessionStart }
  | { mode: "edit"; session: Session };

// AW03 «Nueva clase» always opens over the week.
export function CreateSessionPanel({
  state,
  branch,
  onClose,
  onDone,
}: {
  state: SessionPanelState;
  branch: Branch;
  onClose: () => void;
  onDone: (notice: string | null) => void;
}) {
  const start = state.mode === "create" ? state.start : undefined;
  return (
    <SidePanel
      open={state.mode === "create"}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Nueva clase"
      description={`Sucursal ${branch.name} · sala única`}
    >
      <SessionCreateForm
        key={start ? `${start.date} ${start.time}` : "new"}
        branchId={branch.id}
        start={start}
        onDone={onDone}
      />
    </SidePanel>
  );
}

type PanelView = {
  title: string;
  /** Beside the week; `line` and `eyebrow` say when and who. */
  head: DetailHead;
  /** Over the week and on the phone, under the title. */
  description: ReactNode;
  /** What the head already shows beside the week. */
  tag: ReactNode;
  content: ReactNode;
};

// AW03 (345, P1): a class opens beside the week, which stays usable; on a
// tight laptop it opens over it and on the phone it is its own screen.
export function SessionPanel({
  session,
  beside,
  column,
  branch,
  unreached,
  onClose,
  onDone,
  onUnreached,
}: {
  session: Session;
  beside: boolean;
  /** Its place in the week's grid, while the week is drawn. */
  column: HTMLElement | null;
  branch: Branch;
  /** Whom to write to, once this class was cancelled here (idea 7). */
  unreached: readonly UnreachedClientDto[] | undefined;
  onClose: () => void;
  onDone: (notice: string | null) => void;
  onUnreached: (result: SessionCancellationDto) => void;
}) {
  const pageName = useContext(PageNameContext);
  const [booking, setBooking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const cancellation = cancellationOf(session);
  const roster = useQuery({
    ...sessionRosterQueryOptions(session.id),
    enabled: cancellation === null,
  });
  const name = session.classTypeName;
  const when = `${name} · ${formatDateTime(session.startsAt)}`;
  const status = classStatus(session, roster.data);
  const statusTag = (
    <StatusPill tone={status === "1 lugar" ? "accion" : "neutral"}>
      {status}
    </StatusPill>
  );
  const occupancy = classOccupancyLine(session, roster.data);

  const view: PanelView =
    cancellation !== null
      ? {
          title: beside ? when : "Clase cancelada",
          head: { eyebrow: "Clase cancelada" },
          description: <span className="tipo-titulo-seccion">{when}</span>,
          tag: null,
          content: (
            <CancelledSessionView
              session={session}
              cancellation={cancellation}
              unreached={unreached}
            />
          ),
        }
      : booking
        ? {
            title: "Reservar a una clienta",
            head: { line: when },
            description: when,
            tag: null,
            content: (
              <BookClientForm
                session={session}
                branchId={branch.id}
                full={
                  seatsTaken(session, roster.data?.bookings.length) >=
                  session.capacity
                }
                nextPosition={
                  (roster.data?.waitlist.length ?? session.waitlistCount) + 1
                }
                onBooked={(text) => {
                  setBooking(false);
                  setNotice(text);
                }}
                onChooseAnotherClass={onClose}
              />
            ),
          }
        : {
            title: name,
            head: {
              eyebrow: classTimeLine(session),
              line: (
                <>
                  <User
                    size={16}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  <span className="min-w-0">
                    <Facts>{occupancy}</Facts>
                  </span>
                </>
              ),
              status: statusTag,
            },
            description: `${classTimeLine(session)} · ${occupancy}`,
            tag: beside ? null : (
              <div className="flex pt-3 md:px-6">{statusTag}</div>
            ),
            content: (
              <SessionDetail
                session={session}
                branchId={branch.id}
                notice={notice}
                onBook={() => {
                  setNotice(null);
                  setBooking(true);
                }}
                onDone={onDone}
                onUnreached={onUnreached}
              />
            ),
          };

  // 345, P5: closing the booking goes back to its class, not to the week.
  const close = booking ? () => setBooking(false) : onClose;

  const shown =
    cancellation !== null ? "cancelled" : booking ? "booking" : "class";
  const { kept, slot } = useMovableContent(view.content, shown, beside);

  const frame = !beside ? (
    <SidePanel
      // Cancelling it starts the new screen at its top, on its title.
      key={cancellation === null ? "class" : "cancelled"}
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
      title={view.title}
      description={view.description}
    >
      {view.tag}
      {slot}
    </SidePanel>
  ) : column === null ? null : (
    createPortal(
      <DetailColumn
        // A new view takes the focus to its title.
        key={shown}
        title={view.title}
        head={view.head}
        onClose={close}
      >
        {slot}
      </DetailColumn>,
      column,
    )
  );
  // One tree for both frames, so `kept` is never drawn again (3-A12-03).
  return (
    <PageNameContext value={booking && !beside ? name : pageName}>
      <Fragment key="frame">{frame}</Fragment>
      <Fragment key="content">{kept}</Fragment>
    </PageNameContext>
  );
}
