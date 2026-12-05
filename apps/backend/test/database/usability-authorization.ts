import type { MatrixRow } from './authorization-matrix';

const deny: MatrixRow = { administrator: 'deny', coordinator: 'deny' };

// Follow-up 332's usability batch, split out so the matrix file, already past
// the size limit, gains two lines.
export const usabilityAuthorizationRows = (): Record<string, MatrixRow> => ({
  // Inicio's plan card and the one-time welcome are the Client's own.
  'GET /api/v1/clients/current/home': deny,
  'POST /api/v1/clients/current/welcome': deny,
});
