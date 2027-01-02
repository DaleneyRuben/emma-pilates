import {
  formatListDate,
  formatTime,
  type StaffMemberDto,
} from "@pilates/api-contracts";
import {
  type ApiError,
  isApiError,
  type PendingAttendance,
} from "../../api/problem";
import { firstName } from "./staff-format";

export type StaffField = "email" | "branchIds";

type Problem = { field?: StaffField; message: string };

// Every staff-management refusal the backend answers (IDN-007), by its
// stable code (ADR-0021).
const problems: Record<string, Problem> = {
  email_in_use: {
    field: "email",
    message: "Este correo ya pertenece a otra cuenta.",
  },
  email_belongs_to_client: {
    field: "email",
    message:
      "Este correo pertenece a una cuenta de clienta. No se creó ni se cambió nada; usa otro correo.",
  },
  email_unchanged: {
    field: "email",
    message: "Ya usa este correo.",
  },
  invalid_branch_assignment: {
    field: "branchIds",
    message: "Elige sucursales activas; administración no lleva sucursales.",
  },
  email_throttled: {
    message:
      "Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.",
  },
  trainer_has_upcoming_sessions: {
    message:
      "Todavía tiene clases próximas o un horario semanal en esas sucursales. Cámbiale la instructora desde Horario y vuelve a intentarlo.",
  },
  last_administrator: {
    message:
      "Es la última cuenta de administración activa: no puede cambiar de rol ni desactivarse.",
  },
  own_staff_member: {
    message: "No puedes cambiar tu propio rol ni desactivar tu cuenta.",
  },
  staff_member_deactivated: {
    message: "Esta cuenta ya está desactivada.",
  },
  staff_member_not_pending: {
    message: "Esta persona ya activó su cuenta; no hace falta otro enlace.",
  },
  staff_member_not_found: {
    message:
      "Este miembro ya no existe. Cierra el panel y vuelve a abrir la lista.",
  },
  staff_access_denied: {
    message: "No tienes permiso para cambiar al personal.",
  },
  // FIX-039: the studio's change of an active member's login email.
  staff_member_not_active: {
    message:
      "Esta persona todavía no activó su cuenta; cambia el correo de su invitación.",
  },
  email_change_not_pending: {
    message:
      "Ya no hay un cambio de correo esperando. Cierra el panel y vuelve a abrirlo.",
  },
  invalid_request: {
    message: "Revisa los datos: hay un valor que no es válido.",
  },
};

// Follow-up 78: the signed-in Administrator's own email budget is full
// (BE-013), whatever the address.
export const accountEmailLimitCode = "staff_email_throttled";
export const accountEmailLimitMessage =
  "Enviaste muchos correos en poco tiempo. Espera un momento para enviar otro; los enlaces que ya enviaste siguen sirviendo.";

/** The address was just emailed and no link of it works any more (V07-28). */
export const inviteAgainLater = (waitSeconds: number): string => {
  const minutes = Math.max(1, Math.ceil(waitSeconds / 60));
  return `Ya enviamos un correo a esa dirección hace poco. Espera ${minutes === 1 ? "un minuto" : `${minutes} minutos`} y vuelve a invitar.`;
};

export const isAccountEmailLimit = (error: unknown): error is ApiError =>
  isApiError(error) && error.code === accountEmailLimitCode;

type Member = Pick<StaffMemberDto, "name" | "status">;

const missingClass = (pending: PendingAttendance | undefined): string => {
  if (pending === undefined) return "una de sus clases";
  const { classTypeName, startsAt, moreClasses } = pending;
  const others =
    moreClasses === 0
      ? ""
      : `, y ${moreClasses} ${moreClasses === 1 ? "clase" : "clases"} más`;
  return `${classTypeName}, ${formatListDate(startsAt)}, ${formatTime(startsAt)}${others}`;
};

/**
 * V03-05: only she can save it, or an Administrator seeing the app as her,
 * which needs an account that was activated.
 */
const attendancePending = (
  pending: PendingAttendance | undefined,
  member: Member,
): string => {
  const name = firstName(member.name);
  const who =
    member.status === "pending"
      ? `Primero ${name} tiene que activar su cuenta.`
      : `La guarda ${name}, o tú en la app Emma Pilates Staff: Perfil, «Ver la app como…».`;
  return `Falta guardar la asistencia de ${missingClass(pending)}. ${who}`;
};

/** What to say when changing this member's Role or access is refused. */
export function memberProblem(error: unknown, member: Member): Problem {
  return isApiError(error) && error.code === "trainer_attendance_pending"
    ? { message: attendancePending(error.problem.pendingAttendance, member) }
    : staffProblem(error);
}

export function staffProblem(error: unknown): Problem {
  if (isApiError(error)) {
    const known = problems[error.code];
    if (known !== undefined) return known;
  }
  return { message: "No pudimos guardar. Inténtalo de nuevo." };
}
