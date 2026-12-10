import type { MatrixRow } from './authorization-matrix';

const deny: MatrixRow = { administrator: 'deny', coordinator: 'deny' };

// The staff usability batch (AFT-011), split out so the matrix file, already
// past the size limit, gains two lines.
export const staffBatchAuthorizationRows = (): Record<string, MatrixRow> => ({
  // 3.1: only the Assistant marks «Llegó»; the others read it on the roster.
  'PUT /api/v1/assistant/bookings/{bookingId}/arrival': deny,
  'DELETE /api/v1/assistant/bookings/{bookingId}/arrival': deny,
});
