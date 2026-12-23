import type { MatrixRow } from './authorization-matrix';

const both: MatrixRow = { administrator: 'allow', coordinator: 'allow' };
const list = '/api/v1/administrator/first-class';

// «Primera clase» in «Para contactar»: operations. Kept out of
// authorization-matrix.ts, which is past the file-size limit.
export const firstClassAuthorizationRows = (): Record<string, MatrixRow> => ({
  [`GET ${list}`]: both,
});
