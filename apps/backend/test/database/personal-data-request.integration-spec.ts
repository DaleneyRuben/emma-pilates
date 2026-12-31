import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { today } from './health-pause-test-support';

describe('the copy of the personal data of a Client', () => {
  let world: FreezeMovesWorld;
  beforeAll(async () => {
    world = await startFreezeMovesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  describe('personal-data-request.sql', () => {
    let answer = '';
    beforeAll(async () => {
      const client = await world.newClient('Andrea Copia');
      const plan = await world.sell(
        client.clientId,
        '2026-09-21',
        '2026-12-19',
      );
      const { id } = await world.ask(client, plan, '2026-10-01', '2026-10-05');
      await world.approve(id);
      await world.grant(client.clientId, '2026-09-22', '2026-09-23', {
        note: 'NOTA-DE-SALUD',
      });
      await world.prisma.client.update({
        where: { id: client.clientId },
        data: { invoiceTaxId: '5551234018', invoiceName: 'RAZON-ANDREA' },
      });
      await world.prisma.feedback.create({
        data: {
          id: randomUUID(),
          accountId: client.accountId,
          app: 'CLIENT',
          senderRole: 'client',
          type: 'PROBLEM',
          text: 'COMENTARIO-DE-ANDREA',
          appVersion: '1.7.0',
          appBuild: '1',
          platform: 'IOS',
          osVersion: '18',
          createdAt: today,
        },
      });
      const { email } = await world.prisma.account.findUniqueOrThrow({
        where: { id: client.accountId },
        select: { email: true },
      });
      // The file the runbook runs, as it is; psql would fill the address in.
      const sql = readFileSync(
        join(process.cwd(), '../../docs/runbooks/personal-data-request.sql'),
        'utf8',
      ).replaceAll(":'email'", `'${email}'`);
      const connection = await world.pool.connect();
      try {
        const results = (await connection.query(sql)) as unknown as {
          rows: unknown[];
        }[];
        answer = JSON.stringify(results.map(({ rows }) => rows));
      } finally {
        connection.release(true);
      }
    });

    it('the answer has her name, plan and payment', () => {
      expect(answer).toContain('Andrea Copia');
      expect(answer).toContain('Paquete de 8 clases');
      expect(answer).toContain('confirmed');
    });

    it.each([
      ['the reason of the pause she asked for', 'Viaje'],
      ['the note of her health pause', 'NOTA-DE-SALUD'],
      ['her NIT', '5551234018'],
      ['her invoice name', 'RAZON-ANDREA'],
      ['her comment', 'COMENTARIO-DE-ANDREA'],
    ])('the answer has %s', (_name, value) => {
      expect(answer.includes(value)).toBe(true);
    });
  });
});
