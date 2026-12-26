import type { MatrixRow } from './authorization-matrix';

const dates = { startsOn: '2026-11-01', endsOn: '2026-11-10' };

// Health data: the Administrator and the Coordinator, nobody else. The
// handlers read the bearer credential, not the admin-web cookie.
const both = (body?: MatrixRow['body']): MatrixRow => ({
  administrator: 'allow',
  coordinator: 'allow',
  bearer: true,
  ...(body === undefined ? {} : { body }),
});

export const healthPauseAuthorizationRows = (): Record<string, MatrixRow> => ({
  'GET /api/v1/administrator/clients/{clientId}/health-pauses': both(),
  'POST /api/v1/administrator/clients/{clientId}/health-pauses/preview':
    both(dates),
  'POST /api/v1/administrator/clients/{clientId}/health-pauses': both(dates),
  'POST /api/v1/administrator/health-pauses/{healthPauseId}/preview':
    both(dates),
  'PUT /api/v1/administrator/health-pauses/{healthPauseId}': both({
    ...dates,
    version: 1,
  }),
  'POST /api/v1/administrator/health-pauses/{healthPauseId}/end': both({
    version: 1,
  }),
  // A note is erased for good (audit finding 4-20).
  'DELETE /api/v1/administrator/health-pauses/{healthPauseId}/note': {
    administrator: 'allow',
    coordinator: 'deny',
    bearer: true,
  },
});
