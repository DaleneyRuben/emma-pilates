import {
  formatDateTime,
  formatListDate,
  type FreezeReviewDto,
  type HealthPauseClassDto,
  type HealthPausePreviewDto,
} from "@pilates/api-contracts";
import {
  Bell,
  CalendarDays,
  Check,
  CirclePause,
  Clock,
  Star,
  X,
  type Icon,
} from "../components/ui/icons";
import { boliviaParts } from "../lib/bolivia-time";
import { formatDayCount, formatDayRange } from "../lib/day-range";

/** Something a pause does: what happens and its quiet lines. */
export type PauseEffect = {
  icon: Icon;
  title: string;
  details: readonly string[];
};

const cancelledTitle = (count: number) =>
  count === 1 ? "Se cancela 1 reserva" : `Se cancelan ${count} reservas`;

const cancelledLine = (startsAt: string) =>
  `${formatDateTime(startsAt)} · vuelve a su plan`;

/** 348: what else approving a 15-day pause moves and cancels. */
export function freezeEffects(freeze: FreezeReviewDto): PauseEffect[] {
  const {
    cancelledBookings = [],
    nextPlanStartsOn,
    nextPlanStartsOnAfter,
  } = freeze;
  const effects: PauseEffect[] = [];
  if (nextPlanStartsOn !== undefined && nextPlanStartsOnAfter !== undefined) {
    effects.push({
      icon: CalendarDays,
      title: `Su próximo plan empieza el ${formatListDate(nextPlanStartsOnAfter)}`,
      details: [`Antes, el ${formatListDate(nextPlanStartsOn)}`],
    });
  }
  if (cancelledBookings.length > 0) {
    effects.push({
      icon: X,
      title: cancelledTitle(cancelledBookings.length),
      details: cancelledBookings.map(({ startsAt }) => cancelledLine(startsAt)),
    });
  }
  return effects;
}

const reasons: Record<HealthPauseClassDto["reason"], string | null> = {
  cancelled: null,
  late_cancellation: "Canceló tarde",
  no_show: "Faltó",
  unmarked: "Sin asistencia marcada",
};

const classLine = ({ reason, startsAt }: HealthPauseClassDto) =>
  [formatDateTime(startsAt), reasons[reason]].filter(Boolean).join(" · ");

/** What happens to her 15-day pause, asked for or approved. */
const freezeRow = ({
  effect,
  startsOn,
  endsOn,
  endsOnAfter,
}: HealthPausePreviewDto["freezes"][number]): PauseEffect[] => {
  const range = formatDayRange(startsOn, endsOn);
  switch (effect) {
    case "request_withdrawn":
      return [
        {
          icon: CirclePause,
          title: "Se retira la pausa que pidió",
          details: [range, "Puede volver a pedirla"],
        },
      ];
    case "removed":
      return [
        {
          icon: CirclePause,
          title: "Se quita su pausa de 15 días",
          details: [range, "Puede volver a pedirla"],
        },
      ];
    case "restored":
      return [
        {
          icon: CirclePause,
          title: "Vuelve su pausa de 15 días",
          details: [range],
        },
      ];
    case "shortened":
      return endsOnAfter === null
        ? []
        : [
            {
              icon: CirclePause,
              title: `Su pausa de 15 días termina el ${formatListDate(endsOnAfter)}`,
              details: [
                `Cuenta como usada: ${formatDayCount(startsOn, endsOnAfter)}`,
              ],
            },
          ];
  }
};

// A pause split by a renewal is on two Plans, and ending it closes both
// halves (R14); an API before 1.7.0 names only one.
type Preview = HealthPausePreviewDto & {
  otherPlans?: HealthPausePreviewDto["plan"][];
};

/**
 * 347: what giving, changing, ending or removing a health pause does, only
 * the rows that apply and always in this order. The words are the Staff
 * app's.
 */
export function healthPauseEffects(
  preview: Preview,
  clientFirstName: string,
  today: string,
): PauseEffect[] {
  const { action, plan, nextPlans, freezes, waitlists } = preview;
  const { otherPlans = [] } = preview;
  const { returnedClasses, countedAgain, cancelledBookings } = preview;
  // Ending or removing it is compared with the pause as it stood.
  const before =
    action === "end"
      ? "Con la pausa completa"
      : action === "remove"
        ? "Con la pausa"
        : "Antes";
  const was = (day: string) => `${before}, el ${formatListDate(day)}`;
  const planRow = ({
    planName,
    endsOn,
    endsOnAfter,
  }: HealthPausePreviewDto["plan"]): PauseEffect => {
    const expired =
      endsOn < today && (action === "grant" || action === "change");
    return {
      icon: CalendarDays,
      title: `El plan vence el ${formatListDate(endsOnAfter)}`,
      details: [
        // Two of them are told apart by their names.
        ...(otherPlans.length === 0 ? [] : [planName]),
        ...(endsOn === endsOnAfter
          ? []
          : [
              expired
                ? `Había vencido el ${formatListDate(endsOn)}`
                : was(endsOn),
            ]),
      ],
    };
  };
  const effects: PauseEffect[] = [
    planRow(plan),
    ...otherPlans.map(planRow),
    ...nextPlans.map((next) => ({
      icon: CalendarDays,
      title: `${next.startsOn <= today ? "Su plan nuevo" : "Su próximo plan"} empieza el ${formatListDate(next.startsOnAfter)}`,
      details: [was(next.startsOn)],
    })),
    ...freezes.flatMap(freezeRow),
  ];
  if (preview.recoversFounderPlace) {
    effects.push({
      icon: Star,
      title: "Recupera su membresía fundadora",
      details: [],
    });
  }
  if (returnedClasses.length > 0) {
    effects.push({
      icon: Check,
      title:
        returnedClasses.length === 1
          ? "Vuelve 1 clase a su plan"
          : `Vuelven ${returnedClasses.length} clases a su plan`,
      details: returnedClasses.map(classLine),
    });
  }
  if (countedAgain.length > 0) {
    effects.push({
      icon: X,
      title:
        countedAgain.length === 1
          ? "1 clase vuelve a contar como usada"
          : `${countedAgain.length} clases vuelven a contar como usadas`,
      details: countedAgain.map(classLine),
    });
  }
  if (cancelledBookings.length > 0) {
    effects.push({
      icon: X,
      title: cancelledTitle(cancelledBookings.length),
      details: cancelledBookings.flatMap(({ startsAt }) => {
        const uncovered =
          action !== "grant" && boliviaParts(startsAt).date > plan.endsOnAfter;
        return uncovered
          ? [cancelledLine(startsAt), "Su plan ya no llega a ese día"]
          : [cancelledLine(startsAt)];
      }),
    });
  }
  const lost = preview.cancelledBookingsNotRestored ?? 0;
  if (lost > 0) {
    effects.push({
      icon: X,
      title:
        lost === 1
          ? "La reserva cancelada no se repone"
          : "Las reservas canceladas no se reponen",
      details: [
        lost === 1
          ? "La clase sigue en su plan"
          : "Las clases siguen en su plan",
      ],
    });
  }
  if (waitlists.length > 0) {
    effects.push({
      icon: Clock,
      title:
        waitlists.length === 1
          ? "Sale de 1 lista de espera"
          : `Sale de ${waitlists.length} listas de espera`,
      details: waitlists.map(({ startsAt }) => formatDateTime(startsAt)),
    });
  }
  if (preview.notifiesClient) {
    effects.push({
      icon: Bell,
      title: `Le avisamos a ${clientFirstName}`,
      details: ["Sin decir el motivo"],
    });
  }
  return effects;
}
