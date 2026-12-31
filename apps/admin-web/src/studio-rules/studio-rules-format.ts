import { formatListDate } from "@pilates/api-contracts";
import type { StudioSettingsDto } from "@pilates/api-contracts";
import { boliviaParts } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";

// The Cancellation Window as the apps write it: «2 h 30», «3 h», «45 min».
// The mobile apps have the same formatter in @pilates/mobile-core, which the
// admin web may not depend on.
export function formatCancellationWindow(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0
    ? `${hours} h`
    : `${hours} h ${String(rest).padStart(2, "0")}`;
}

const count = (value: number, singular: string, plural: string) =>
  `${value} ${value === 1 ? singular : plural}`;

/** 356 (R22): the free classes a host gives, not the friends she invites. */
export const freeClassesLabel =
  "Clases gratis que cada clienta puede regalar por mes";

/** «mar 18 ene 2028»: the Opening Date may be years away, so it says which. */
export const openingDayLabel = (date: string): string =>
  `${formatListDate(date)} ${date.slice(0, 4)}`;

type Rule = { label: string; value: string };

// The Paid Evaluation's price and fee, which the Coordinator reads as null
// (ADR-0108). FIX-090: she still sees the rule, without the amounts.
const evaluationRule = (settings: StudioSettingsDto): Rule => ({
  label: "Evaluación nutricional pagada",
  value:
    settings.evaluationPriceCentavos === null ||
    settings.nutritionistFeeCentavos === null
      ? "Con precio · el monto y el pago a la nutricionista los ve la administración"
      : `${formatBolivianos(settings.evaluationPriceCentavos)} · ${formatBolivianos(settings.nutritionistFeeCentavos)} para la nutricionista`,
});

// AW36's «Reglas fijas»: the Studio Settings only a release changes.
// RW-ajustes-reglas-sin-tope (follow-up 333): no weekly limit, and a late
// cancellation is allowed and deducts the class (booking ADR-0016).
export const fixedRules = (settings: StudioSettingsDto): Rule[] => [
  {
    label: "Clases por semana",
    value: "Sin límite · cada plan puede recomendar cuántas",
  },
  {
    label: "Ventana de cancelación",
    value: `Hasta ${formatCancellationWindow(settings.cancellationWindowMinutes)} antes la clase vuelve al plan; después se puede cancelar y la clase se descuenta`,
  },
  {
    label: "Revisión del mínimo de reservas",
    value: `${formatCancellationWindow(settings.minimumBookingsCheckLeadMinutes)} antes de cada clase`,
  },
  {
    label: "Fecha de inicio de un plan",
    value: `Hasta ${count(settings.startDateLimitDays, "día", "días")} después de la compra`,
  },
  {
    label: "Membresía fundadora",
    value: `${settings.founderPlaces} lugares · ${settings.founderDiscountPercent} % de descuento · se pierde con más de ${count(settings.founderGapDays, "día", "días")} sin plan`,
  },
  {
    label: "Invita a una amiga",
    value: `${count(settings.guestPassesPerClient, "clase de invitada", "clases de invitada")} por persona · +${count(settings.inviteRewardClasses, "clase", "clases")} cuando la amiga compra`,
  },
  evaluationRule(settings),
];

// The configurable rules as the Coordinator reads them, without the form
// (ADR-0108): the Administrator alone saves them.
export const configurableRules = (settings: StudioSettingsDto): Rule[] => [
  {
    label: "Mínimo de reservas por clase",
    value: count(settings.minimumBookings, "reserva", "reservas"),
  },
  {
    label: "Días adelante que una clienta puede reservar",
    value: count(settings.bookingWindowDays, "día", "días"),
  },
  {
    label: freeClassesLabel,
    value: count(settings.invitesPerHostPerMonth, "clase", "clases"),
  },
  {
    label: "Impuestos sobre las ventas",
    value: `${settings.taxRatePercent} %`,
  },
  {
    label: "Meta de renovación de la coordinadora",
    value: `${settings.renewalTargetMonths1To6Percent} % en los meses 1 a 6 · ${settings.renewalTargetMonths7To12Percent} % en los meses 7 a 12 · ${settings.renewalTargetFromMonth13Percent} % desde el mes 13`,
  },
  {
    label: "Fecha de apertura",
    value:
      settings.openingDate === null
        ? "Todavía sin fecha"
        : openingDayLabel(settings.openingDate),
  },
];

export const versionLine = (settings: StudioSettingsDto): string =>
  settings.updatedByName === null
    ? `Versión ${settings.version} · valores iniciales`
    : `Versión ${settings.version} · guardada el ${formatListDate(
        boliviaParts(settings.updatedAt).date,
      )} por ${settings.updatedByName}`;
