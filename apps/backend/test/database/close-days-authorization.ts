import type { MatrixRow } from './authorization-matrix';

const dates = { startsOn: '2026-11-01', endsOn: '2026-11-02' };

// «Cerrar días»: only the Administrator (owner, 2026-12-23). The handlers
// read the bearer credential, not the admin-web cookie.
const administratorOnly = (body: MatrixRow['body']): MatrixRow => ({
  administrator: 'allow',
  coordinator: 'deny',
  bearer: true,
  body,
});

export const closeDaysAuthorizationRows = (): Record<string, MatrixRow> => ({
  'POST /api/v1/administrator/branches/{branchId}/closures/preview':
    administratorOnly(dates),
  'POST /api/v1/administrator/branches/{branchId}/closures': administratorOnly({
    ...dates,
    reason: 'blockades',
    addsDays: true,
  }),
});
