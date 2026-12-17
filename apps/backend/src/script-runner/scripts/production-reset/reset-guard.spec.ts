import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  confirmationPhrase,
  resetExpiresAt,
  resetRefusal,
} from './reset-guard';
import { emptiedSchemas } from './reset-tables';

const allowed = {
  confirmation: confirmationPhrase,
  database: 'emma',
  reportingEnvironment: undefined,
  now: new Date('2026-12-17T15:00:00.000Z'),
};

describe('the production reset guard (REL-019)', () => {
  it('lets production and a disposable test database through with the exact phrase', () => {
    expect(confirmationPhrase).toBe('VACIAR PRODUCCION EMMA');
    expect(resetRefusal(allowed)).toBeNull();
    expect(
      resetRefusal({ ...allowed, database: 'pilates_test_0a1b2c3d4e5f' }),
    ).toBeNull();
  });

  it.each([
    ['vaciar produccion emma'],
    ['VACIAR PRODUCCIÓN EMMA'],
    [' VACIAR PRODUCCION EMMA'],
    ['VACIAR PRODUCCION EMMA '],
    [''],
    [undefined],
    [42],
  ])('refuses the confirmation %p', (confirmation) => {
    expect(resetRefusal({ ...allowed, confirmation })).toBe(
      'confirmation_mismatch',
    );
  });

  it.each([
    ['emma_staging'],
    ['emma_vacia'],
    ['emma_pilates'],
    ['pilates_dev_sim'],
    ['defaultdb'],
    ['Emma'],
  ])('refuses the database %s', (database) => {
    expect(resetRefusal({ ...allowed, database })).toBe(
      'database_not_resettable',
    );
  });

  it('refuses whenever the job says it is staging, whatever the database', () => {
    expect(resetRefusal({ ...allowed, reportingEnvironment: 'staging' })).toBe(
      'environment_staging',
    );
  });

  it('refuses once real Clients could exist, after January 2027', () => {
    expect(
      resetRefusal({
        ...allowed,
        now: new Date(resetExpiresAt.getTime() - 1),
      }),
    ).toBeNull();
    expect(resetRefusal({ ...allowed, now: resetExpiresAt })).toBe(
      'reset_expired',
    );
  });

  it('empties exactly the schemas Prisma owns, so a new schema is never missed', () => {
    const schema = readFileSync(
      resolve(__dirname, '../../../../prisma/schema.prisma'),
      'utf8',
    );
    const declared = /schemas\s*=\s*\[([^\]]*)\]/.exec(schema)?.[1] ?? '';
    const names = [...declared.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect([...emptiedSchemas].sort()).toEqual(names.sort());
  });
});
