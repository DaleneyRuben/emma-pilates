import type { CancellableSession } from "../administrator/cancel-class-screen";

/**
 * The params of the routes the redesign round 2 adds (implementation plan,
 * P0C item 2). Each screen reads its own `route.params` with these types; the
 * phase 1 package that owns the screen may widen them, never narrow them.
 */

/** E-H12/H13: a class's roster, from Hoy, Horario or Inicio. */
export type ClassRosterParams = { sessionId: string };

/**
 * E-H15: one evaluation of the day, for the Administrator and the Coordinator.
 * `date` and `branchId` name the day list it was opened from, which the
 * detail reads again (there is no single-evaluation read).
 */
export type EvaluationDetailParams = {
  evaluationId: string;
  date?: string;
  branchId?: string | null;
};

/**
 * E-I10/H06: report a fault from a class (its Branch) or from Perfil (a
 * Branch picked on FaultBranchPicker when she works in more than one).
 */
export type ReportFaultParams = { sessionId: string } | { branchId: string };

/** E-D41a: the class whose attendance the Administrator reviews (the notice carries the session). */
export type AttendanceReviewParams = { sessionId: string };

/** E-D44: a Nutritionist's request for days off. */
export type DaysOffRequestParams = { dayOffId: string };

/** E-D43: the sale someone reported as wrong. */
export type SaleMistakeParams = { paymentId: string };

/** E-K02/C16: a Client's contact history («Contactos»). */
export type ClientContactsParams = { clientId: string; clientName?: string };

/**
 * E-D04/D39 (decision 5.1): `queue` asks Confirmar pago to go on to the next
 * pending payment after a decision, as when she opens it from a notification.
 */
export type ReviewPaymentParams = { paymentId: string; queue?: boolean };

/**
 * Cancelar clase: from «Cancelar una clase» with the chosen session, or from a
 * class roster (E-H12 «Cancelar esta clase») with only its id.
 */
export type CancelSessionParams = { session: CancellableSession } | { sessionId: string };
