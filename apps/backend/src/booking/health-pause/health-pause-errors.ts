import type { HealthPauseRefusalCode } from './plan-health-pause';

export type HealthPauseErrorCode =
  | HealthPauseRefusalCode
  | 'health_pause_access_denied'
  | 'health_pause_starts_too_early'
  | 'health_pause_client_not_found'
  | 'health_pause_not_found'
  | 'health_pause_changed'
  | 'health_pause_note_invalid'
  | 'idempotency_key_reused';

// Spanish: the web and the Staff app may show the detail as it comes.
const problems: Record<HealthPauseErrorCode, [status: number, text: string]> = {
  health_pause_dates_invalid: [400, 'Revisa las fechas de la pausa.'],
  health_pause_note_invalid: [400, 'La nota tiene como máximo 500 letras.'],
  health_pause_access_denied: [403, 'No tienes permiso para esto.'],
  health_pause_client_not_found: [404, 'No encontramos a esta clienta.'],
  health_pause_not_found: [404, 'Esta pausa ya no existe.'],
  health_pause_ends_in_past: [
    409,
    'El último día de la pausa puede ser ayer o después.',
  ],
  health_pause_starts_too_early: [
    409,
    'Solo la administradora puede empezarla tan atrás.',
  ],
  health_pause_already_ended: [409, 'Esta pausa ya terminó.'],
  health_pause_overlaps: [409, 'Ya tiene una pausa en esas fechas.'],
  health_pause_no_plan: [409, 'No tiene un plan ese día.'],
  health_pause_attended: [409, 'Vino a clase ese día o después.'],
  health_pause_payment_observed: [
    409,
    'Hay un pago por regularizar. Lo resuelve la administradora.',
  ],
  health_pause_class_already_used: [
    409,
    'Ya usó esa clase: cancela antes una reserva.',
  ],
  health_pause_no_classes_left: [409, 'No le quedan clases en este plan.'],
  health_pause_other_outside_plan: [
    409,
    'Otra de sus pausas quedaría fuera de su plan. Cámbiala o quítala primero.',
  ],
  health_pause_changed: [
    409,
    'Otra persona cambió esta pausa. Mírala de nuevo.',
  ],
  idempotency_key_reused: [409, 'Esta solicitud ya se usó para otra pausa.'],
};

export class HealthPauseError extends Error {
  readonly status: number;

  constructor(
    readonly code: HealthPauseErrorCode,
    detail: string = problems[code][1],
  ) {
    super(detail);
    this.name = 'HealthPauseError';
    this.status = problems[code][0];
  }
}
