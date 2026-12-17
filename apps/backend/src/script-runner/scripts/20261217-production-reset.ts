import type { ScriptDefinition } from '../run-script';
import { resetRefusal } from './production-reset/reset-guard';
import {
  keptReferenceRows,
  listResetTables,
  resetTables,
  rowCount,
  rowsAfter,
  tablesWithoutPrivilege,
  unknownTables,
} from './production-reset/reset-tables';

// The images bucket the reset leaves behind; emptied by hand (step 2 of
// docs/store/production-reset.md), since this job carries no R2 keys.
const imagesBucket = 'emma-pilates-prod-images';
const resetTimeoutMs = 10 * 60_000;

// REL-019, run once (docs/store/production-reset.md): production held only
// test data until the stores approved the apps, so every table of the
// booking, back_office, studio and system schemas and pg-boss's jobs are
// emptied, keeping only the migrations, the script runs and the reference
// rows the migrations insert. This is the one documented exception to soft
// deletion. It refuses without the exact phrase, on any database but
// production's or a disposable test one, and after January 2027.
export const productionReset: ScriptDefinition = {
  requiredParams: ['confirmation'],
  run: async (context) => {
    const { prisma, log } = context;
    const [{ database }] = await prisma.$queryRawUnsafe<{ database: string }[]>(
      'select current_database() as database',
    );
    const refusal = resetRefusal({
      confirmation: context.params.confirmation,
      database,
      reportingEnvironment: process.env.ERROR_REPORTING_ENVIRONMENT,
      now: context.now(),
    });
    if (refusal !== null) throw new Error(refusal);
    log('production_reset_target', { database, dryRun: context.dryRun });

    for (const table of await unknownTables(prisma)) {
      log('production_reset_table_skipped', { table });
    }
    const tables = await listResetTables(prisma);
    const unprivileged = await tablesWithoutPrivilege(prisma, tables);
    if (unprivileged.length > 0) {
      throw new Error(`reset_privilege_missing: ${unprivileged.join(', ')}`);
    }
    let rowsRemoved = 0;
    for (const table of tables) {
      const rowsNow = await rowCount(prisma, table.sql);
      const after = await rowsAfter(prisma, table);
      rowsRemoved += rowsNow - after;
      log('production_reset_table', {
        table: table.table,
        action: table.action,
        rowsNow,
        rowsAfter: after,
      });
    }
    log('production_reset_kept', await keptReferenceRows(prisma));
    log('production_reset_images', {
      bucket: imagesBucket,
      imageAssets: await rowCount(prisma, 'system.image_assets'),
      step: 'empty the bucket by hand after the reset',
    });

    if (context.dryRun) {
      log('production_reset_dry_run', { tables: tables.length, rowsRemoved });
      return;
    }
    await prisma.$transaction((tx) => resetTables(tx, tables), {
      maxWait: 60_000,
      timeout: resetTimeoutMs,
    });
    log('production_reset_done', { tables: tables.length, rowsRemoved });
  },
};
