import type { MatrixRow } from './authorization-matrix';

const both: MatrixRow = { administrator: 'allow', coordinator: 'allow' };
const staffApp: MatrixRow = { ...both, bearer: true };
const list = '/api/v1/administrator/unfinished-purchases';

// «Compras sin terminar»: operations (booking ADR-0020). Kept out of
// authorization-matrix.ts, which is past the file-size limit.
export const unfinishedPurchaseAuthorizationRows = (): Record<
  string,
  MatrixRow
> => ({
  [`GET ${list}`]: both,
  [`POST ${list}/{purchaseIntentId}/close`]: both,
  [`DELETE ${list}/{purchaseIntentId}/contacted`]: both,
  [`POST ${list}/{purchaseIntentId}/contacted`]: both,
  'GET /api/v1/assistant/clients/{clientId}/open-purchase': staffApp,
  'POST /api/v1/assistant/purchase-intents/{purchaseIntentId}/close': staffApp,
});
