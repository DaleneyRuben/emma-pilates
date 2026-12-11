import type { MatrixRow } from './authorization-matrix';

const deny: MatrixRow = { administrator: 'deny', coordinator: 'deny' };
const both: MatrixRow = { administrator: 'allow', coordinator: 'allow' };
const administratorOnly = (extra: Partial<MatrixRow> = {}): MatrixRow => ({
  administrator: 'allow',
  coordinator: 'deny',
  ...extra,
});

// The staff usability batch (AFT-011), split out so the matrix file, already
// past the size limit, gains two lines.
export const staffBatchAuthorizationRows = (): Record<string, MatrixRow> => ({
  // 3.1: only the Assistant marks «Llegó»; the others read it on the roster.
  'PUT /api/v1/assistant/bookings/{bookingId}/arrival': deny,
  'DELETE /api/v1/assistant/bookings/{bookingId}/arrival': deny,
  // Scenario 6: only the Administrator answers «Asistencia por revisar».
  'GET /api/v1/administrator/attendance-reviews': administratorOnly(),
  'PUT /api/v1/administrator/attendance-reviews/{reviewId}/answer':
    administratorOnly({ body: { answer: 'someone_attended' } }),
  'POST /api/v1/administrator/attendance-reviews/{reviewId}/reopen':
    administratorOnly(),
  // 2.1: «Días libres» are the Nutritionist's; the studio decides them.
  'GET /api/v1/nutritionist/days-off': deny,
  'POST /api/v1/nutritionist/days-off': deny,
  'DELETE /api/v1/nutritionist/days-off/{dayOffId}': deny,
  'GET /api/v1/administrator/days-off': both,
  'POST /api/v1/administrator/days-off/{dayOffId}/approve': both,
  'POST /api/v1/administrator/days-off/{dayOffId}/reject': {
    ...both,
    body: { reason: 'Semana de evaluaciones' },
  },
  // 4.2: contacts logged by hand, like «Para contactar» (ADR-0102).
  'GET /api/v1/administrator/clients/{clientId}/contacts': both,
  'POST /api/v1/administrator/clients/{clientId}/contacts': {
    ...both,
    body: { outcome: 'no_answer' },
  },
  'DELETE /api/v1/administrator/clients/{clientId}/contacts/{contactId}': both,
  // 3.7: the seller's «Avisar a administración»; the API answers 404 for a
  // sale that does not exist.
  'GET /api/v1/assistant/payments/{paymentId}/mistake-report': both,
  'PUT /api/v1/assistant/payments/{paymentId}/mistake-report': {
    ...both,
    body: { reason: 'Cobré el plan equivocado' },
  },
  // OQ-22: the «Ventas» card on the client file; the API answers 404 for a
  // Client that does not exist.
  'GET /api/v1/assistant/clients/{clientId}/sales': both,
  // BG-4: the Trainer's own classes without attendance.
  'GET /api/v1/trainer/sessions/attendance-pending': deny,
  // OQ-10: «Asistió» and clearing a mark, like «Faltó»: the Administrator
  // corrects them, the Coordinator never.
  'POST /api/v1/nutritionist/evaluations/{evaluationId}/attended':
    administratorOnly(),
  'DELETE /api/v1/nutritionist/evaluations/{evaluationId}/attendance':
    administratorOnly(),
});
