import type { MatrixRow } from './authorization-matrix';

const both: MatrixRow = { administrator: 'allow', coordinator: 'allow' };
const operations = '/api/v1/administrator';

// «Primera clase» and «Por vencer» in «Para contactar»: operations. Kept out of
// authorization-matrix.ts, which is past the file-size limit.
export const contactListsAuthorizationRows = (): Record<string, MatrixRow> => ({
  [`GET ${operations}/first-class`]: both,
  [`GET ${operations}/plans-ending`]: both,
});
