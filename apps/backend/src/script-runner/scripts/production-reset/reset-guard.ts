// REL-019: the production reset empties a database, so it runs only where
// that is the documented intent, and only after the owner types the phrase.

// The phrase the owner types in the Run Script params. Exact: no trimming,
// no case folding, no accents.
export const confirmationPhrase = 'VACIAR PRODUCCION EMMA';

// Production's database on Aiven (docs/runbooks/production-release.md).
// Staging is `emma_staging` on the same server, so the name tells them apart.
const productionDatabase = 'emma';
// The disposable databases the integration specs create (and CI's container).
const testDatabasePrefix = 'pilates_test_';

// The reset is meant for the test data on production before the first real
// Client. The script stays in the release as the record of what ran, so it
// stops working on its own once real Clients could be there: midnight in La
// Paz after 31 January 2027. A later reset needs a new, reviewed script.
export const resetExpiresAt = new Date('2027-02-01T04:00:00.000Z');

export type ResetRefusal =
  | 'confirmation_mismatch'
  | 'environment_staging'
  | 'database_not_resettable'
  | 'reset_expired';

export const resetRefusal = (input: {
  confirmation: unknown;
  database: string;
  reportingEnvironment: string | undefined;
  now: Date;
}): ResetRefusal | null => {
  if (input.confirmation !== confirmationPhrase) return 'confirmation_mismatch';
  if (input.reportingEnvironment === 'staging') return 'environment_staging';
  if (
    input.database !== productionDatabase &&
    !input.database.startsWith(testDatabasePrefix)
  ) {
    return 'database_not_resettable';
  }
  if (input.now.getTime() >= resetExpiresAt.getTime()) return 'reset_expired';
  return null;
};
