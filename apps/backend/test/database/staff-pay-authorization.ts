import type { MatrixRow } from './authorization-matrix';

const administratorOnly = (extra: Partial<MatrixRow> = {}): MatrixRow => ({
  administrator: 'allow',
  coordinator: 'deny',
  ...extra,
});

// Owner, 2026-11-28 (staff payments): only the Administrator sets and pays
// salaries; the Coordinator never sees pay. The probe's unknown Staff Member
// answers 404 after the Role passed.
export const staffPayAuthorizationRows = (): Record<string, MatrixRow> => ({
  'GET /api/v1/administrator/staff-members/{staffMemberId}/salaries':
    administratorOnly(),
  'POST /api/v1/administrator/staff-members/{staffMemberId}/salaries':
    administratorOnly({
      body: {
        amountCentavos: 280_000,
        effectiveFrom: `${new Date().getUTCFullYear() + 1}-01`,
      },
    }),
  // AFT-026: an Instructora's «Período de pago».
  'GET /api/v1/administrator/staff-members/{staffMemberId}/pay-period':
    administratorOnly(),
  'PUT /api/v1/administrator/staff-members/{staffMemberId}/pay-period':
    administratorOnly({ body: { period: 'WEEKLY' } }),
  'GET /api/v1/administrator/staff-pay': administratorOnly({
    query: '?month=2026-11',
  }),
});
