import type { MatrixRow } from './authorization-matrix';

const deny: MatrixRow = { administrator: 'deny', coordinator: 'deny' };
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
});
