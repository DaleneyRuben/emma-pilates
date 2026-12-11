import { formatListDate, type NutritionistAgendaEntryDto } from "@pilates/api-contracts";

import { contactPhoneLabel, contactWhatsAppHref } from "../coordinator/contact-list-copy";
import { addCivilDays, civilDateChip, civilDateOf, clockTime } from "./nutritionist-format";

const kindLabel: Record<NutritionistAgendaEntryDto["kind"], string> = {
  first: "Primera evaluación",
  follow_up: "Seguimiento",
};

// An older API sends no phone. Design principles §5: she sees no payment word.
const phoneOf = (entry: NutritionistAgendaEntryDto): string | null => entry.clientPhone ?? null;

/** The block's big line: «Hoy · 09:45», «Mañana · 09:45», or «Lun 23 nov · 09:45». */
export function nextAppointmentTitle(entry: NutritionistAgendaEntryDto, today: string): string {
  const date = civilDateOf(entry.startsAt);
  const day =
    date === today || date === addCivilDays(today, 1)
      ? civilDateChip(date, today)
      : formatListDate(date).replace(/^./, (first) => first.toUpperCase());
  return `${day} · ${clockTime(entry.startsAt)}`;
}

/** «Primera evaluación · 45 min» under her name in the block. */
export function nextAppointmentDetail(entry: NutritionistAgendaEntryDto): string {
  return `${kindLabel[entry.kind]} · ${entry.durationMinutes} min`;
}

/** E-N13a: a past evaluation's big line, «mié 25 nov · 09:00». */
export function unmarkedEvaluationTitle(entry: NutritionistAgendaEntryDto): string {
  return `${formatListDate(civilDateOf(entry.startsAt))} · ${clockTime(entry.startsAt)}`;
}

/** A row's time column (redesign E-N01, N13): the hour alone, «09:00». */
export function laterAppointmentTime(entry: NutritionistAgendaEntryDto): string {
  return clockTime(entry.startsAt);
}

/** A row's quiet line: «Hoy · Seguimiento», «Mañana · …» or «lun 30 nov · Seguimiento». */
export function laterAppointmentMeta(entry: NutritionistAgendaEntryDto, today: string): string {
  return `${civilDateChip(civilDateOf(entry.startsAt), today)} · ${kindLabel[entry.kind]}`;
}

/** E-N13: a past row's quiet line always names its day, «mié 25 nov · Seguimiento». */
export function unmarkedRowMeta(entry: NutritionistAgendaEntryDto): string {
  return `${formatListDate(civilDateOf(entry.startsAt))} · ${kindLabel[entry.kind]}`;
}

/** E-N01a, N13a: «¿Asistió Mariana?», with her first name. */
export function attendanceQuestion(entry: NutritionistAgendaEntryDto): string {
  return `¿Asistió ${entry.clientName.split(" ")[0] ?? entry.clientName}?`;
}

/** The wa.me link to her phone, or null when it cannot open WhatsApp (as Para contactar does). */
export function appointmentWhatsAppHref(entry: NutritionistAgendaEntryDto): string | null {
  return contactWhatsAppHref(phoneOf(entry));
}

/** Why the block has no WhatsApp button: «Sin teléfono» or «Celular incompleto». */
export function missingWhatsAppNote(entry: NutritionistAgendaEntryDto): string {
  return `${contactPhoneLabel(phoneOf(entry))} para WhatsApp`;
}
