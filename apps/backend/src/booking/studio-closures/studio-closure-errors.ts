export type StudioClosureErrorCode =
  | 'studio_closure_invalid'
  | 'studio_closure_reason_required'
  | 'studio_closure_access_denied'
  | 'studio_closure_branch_not_found'
  | 'studio_closure_in_past'
  | 'studio_closure_too_far'
  | 'studio_closure_already_closed'
  | 'idempotency_key_reused';

// Spanish: the web may show the detail as it comes.
const problems: Record<StudioClosureErrorCode, [status: number, text: string]> =
  {
    studio_closure_invalid: [400, 'Revisa las fechas del cierre.'],
    studio_closure_reason_required: [
      400,
      'Escribe el motivo, hasta 40 letras.',
    ],
    studio_closure_access_denied: [403, 'No tienes permiso para esto.'],
    studio_closure_branch_not_found: [404, 'Esta sucursal ya no existe.'],
    studio_closure_in_past: [409, 'Elige desde hoy en adelante.'],
    studio_closure_too_far: [409, 'Solo puedes cerrar los próximos 30 días.'],
    studio_closure_already_closed: [409, 'Esos días ya están cerrados.'],
    idempotency_key_reused: [409, 'Esta solicitud ya se usó para otro cierre.'],
  };

export class StudioClosureError extends Error {
  readonly status: number;

  constructor(
    readonly code: StudioClosureErrorCode,
    detail: string = problems[code][1],
  ) {
    super(detail);
    this.name = 'StudioClosureError';
    this.status = problems[code][0];
  }
}
