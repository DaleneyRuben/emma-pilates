import { type ClientOverviewDto, formatListDate } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  type BookingClosure,
  bookingClosure,
  useStudioRules,
} from "@pilates/mobile-core";

import { freezeRange } from "../administrator/freeze-format";
import { canBookFromLine, canEndPause } from "../health-pause/health-pause-copy";
import { useClientHealthPauses } from "../health-pause/use-health-pause";
import { type WholePause, wholePauses } from "../health-pause/whole-pause";
import { useStaffFetcher } from "../staff-fetcher";
import { useStaffRole } from "../staff-role";
import { RowCard } from "../ui/card-pieces";
import { PlainRow } from "../ui/plain-rows";

type Freeze = NonNullable<ClientOverviewDto["subscription"]["freeze"]>;
type Days = { endsOn: string; startsOn: string };

/** «hasta el dom 20 dic» once it runs, both days before (E-C20, E-C20d). */
const pausedTitle = ({ endsOn, startsOn }: Days, today: string) =>
  startsOn <= today
    ? `En pausa hasta el ${formatListDate(endsOn)}`
    : `En pausa del ${freezeRange(startsOn, endsOn)}`;

/**
 * FIX-090 (audit C3): the plan's Freeze, so front desk can say why a day
 * cannot be booked; nothing once it ended, or when refused or withdrawn. Both
 * kinds of pause read alike to reception (E-C20b): when she is back.
 */
export function freezeLines(
  freeze: Freeze | null | undefined,
  today: string,
  closure: BookingClosure | null = null,
): { title: string; note?: string } | null {
  if (freeze == null || freeze.endsOn < today) return null;
  if (freeze.state === "approved") {
    return { title: pausedTitle(freeze, today), note: canBookFromLine(freeze.endsOn, closure) };
  }
  if (freeze.state === "requested") {
    const days = `del ${formatListDate(freeze.startsOn)} al ${formatListDate(freeze.endsOn)}`;
    return { title: `Pidió pausar ${days}`, note: "Por revisar" };
  }
  return null;
}

/**
 * The pauses of her plan, as her file tells them. Only the Administrator and
 * the Coordinator ask for the health ones (rule 14); `canGive` waits for that
 * answer while a pause shows, so «Pausa por salud» never comes and goes.
 */
export function useClientPauses(
  clientId: string,
  subscription: ClientOverviewDto["subscription"] | undefined,
) {
  const manages = useStaffRole() !== "assistant" && subscription?.subscription != null;
  const { list, query } = useClientHealthPauses(clientId, manages);
  const today = boliviaCivilDate(new Date());
  const freeze = subscription?.freeze;
  const closure = bookingClosure(useStudioRules(useStaffFetcher()));
  const lines = freezeLines(freeze, today, closure);
  // Oldest first: the one that runs, or the next to start.
  const health = manages
    ? wholePauses(list?.pauses ?? [])
        .filter(canEndPause)
        .reverse()
    : [];
  const waiting = manages && query.isPending && lines !== null;
  return {
    canGive: manages && !waiting && health.length === 0,
    freeze,
    health,
    known: !waiting,
    lines,
    manages,
    running: freeze?.state === "approved" && lines !== null && freeze.startsOn <= today,
    shown: lines !== null || health.length > 0,
    today,
  };
}

/** Staff pick E4 A (E-C09, E-C20): each pause between its own lines. */
export function ClientFreezeRow({
  onOpen,
  pauses,
}: {
  onOpen: (pause: WholePause) => void;
  pauses: ReturnType<typeof useClientPauses>;
}) {
  const { freeze, health, known, lines, manages, shown, today } = pauses;
  if (!shown) return null;
  const isFreeze = ({ ids }: WholePause) => freeze != null && ids.includes(freeze.id);
  const isHealth = health.some(isFreeze);
  const note = !manages
    ? lines?.note
    : !known
      ? undefined
      : freeze?.state === "approved"
        ? "Aprobada"
        : lines?.note;
  return (
    <RowCard testID="client-freeze-card">
      {lines === null || isHealth ? null : (
        <PlainRow
          accessibilityLabel={[lines.title, note].filter(Boolean).join(". ")}
          detail={note}
          // The day she can book again, whole on a narrow phone (STA-031).
          detailWhole
          icon="circlePause"
          label={lines.title}
          testID="client-freeze-row"
        />
      )}
      {health.map((pause) => (
        <PlainRow
          accessibilityLabel={`${pausedTitle(pause, today)}. Por salud`}
          detail="Por salud"
          icon="circlePause"
          key={pause.id}
          label={pausedTitle(pause, today)}
          onPress={() => onOpen(pause)}
          testID={isFreeze(pause) ? "client-freeze-row" : `client-pause-${pause.id}`}
        />
      ))}
    </RowCard>
  );
}
