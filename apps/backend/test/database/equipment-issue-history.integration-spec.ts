import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { backOfficeOperations } from '../../src/back-office/back-office-http';
import { createPrismaEquipment } from '../../src/back-office/equipment/prisma-equipment';
import { createPrismaEquipmentStocks } from '../../src/back-office/equipment/prisma-equipment-stocks';
import { createPrismaEquipmentTypes } from '../../src/back-office/equipment/prisma-equipment-types';
import { createPrismaSessionEquipment } from '../../src/back-office/equipment/prisma-session-equipment';
import { StaffBranchEquipmentController } from '../../src/back-office/equipment/trainer-equipment.controller';
import { configureApplication } from '../../src/http/configure-application';
import { ProblemDetailsFilter } from '../../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../../src/system-identity/authentication/authentication.controller';
import {
  branchIdOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const centro = branchIdOf('centro');

describe('equipment issues', () => {
  let world: EvaluationTestWorld;
  let balones: string;
  const now = () => fixtureNow;
  const paola = () => world.principalOf('paola.mendoza@example.com');
  const equipment = () => createPrismaEquipment(world.prisma, { now });
  const stocks = () => createPrismaEquipmentStocks(world.prisma, { now });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    balones = (
      await createPrismaEquipmentTypes(world.prisma, { now }).createType(
        { name: 'Balones', tracking: 'quantity' },
        await paola(),
      )
    ).id;
    await stocks().setStockQuantity(
      { branchId: centro, typeId: balones, quantity: 12 },
      await paola(),
    );
  });
  afterAll(async () => {
    await world?.stop();
  });

  describe('a report sent twice', () => {
    let app: INestApplication<App>;
    beforeAll(async () => {
      const module = await Test.createTestingModule({
        controllers: [StaffBranchEquipmentController],
        providers: [
          {
            provide: backOfficeOperations,
            useValue: {
              sessionEquipment: createPrismaSessionEquipment(world.prisma, {
                now,
              }),
            },
          },
          {
            provide: authenticatedPrincipalResolver,
            useValue: () => world.principalOf('emma.vargas@example.com'),
          },
          { provide: APP_FILTER, useClass: ProblemDetailsFilter },
        ],
      }).compile();
      app = module.createNestApplication();
      configureApplication(app);
      await app.init();
    });
    afterAll(async () => {
      await app?.close();
    });

    const send = (key: string, description: string) =>
      request(app.getHttpServer())
        .post(`/api/v1/staff/branches/${centro}/equipment-issues`)
        .set('Authorization', `Bearer ${'a'.repeat(43)}`)
        .set('Idempotency-Key', key)
        .send({ typeId: balones, quantity: 2, description });
    const kept = async (description: string) => ({
      damaged: (
        await world.prisma.equipmentIssue.findMany({
          where: { description },
          select: { quantity: true },
        })
      ).reduce((sum, { quantity }) => sum + (quantity ?? 0), 0),
      notices: await world.prisma.notification.count({
        where: {
          type: 'equipment_issue_reported',
          accountId: (await paola()).accountId,
          message: { contains: description },
        },
      }),
    });

    it('one report is saved once', async () => {
      expect((await send(randomUUID(), 'Una vez')).status).toBe(201);
      await expect(kept('Una vez')).resolves.toEqual({
        damaged: 2,
        notices: 1,
      });
    });

    it('the same report sent again after a lost answer is saved once', async () => {
      const key = randomUUID();
      expect((await send(key, 'Se corta')).status).toBe(201);
      await send(key, 'Se corta');
      await expect(kept('Se corta')).resolves.toEqual({
        damaged: 2,
        notices: 1,
      });
    });
  });

  it('the studio web saves once a report sent again', async () => {
    const key = randomUUID();
    const damage = {
      branchId: centro,
      typeId: balones,
      quantity: 1,
      description: 'Dos veces',
    };
    const first = await stocks().reportStockDamage(damage, await paola(), key);
    await expect(
      stocks().reportStockDamage(damage, await paola(), key),
    ).resolves.toEqual(first);
    const { id } = await equipment().createEquipment(
      { branchId: centro, kind: 'reformer', number: 33 },
      await paola(),
    );
    const fault = {
      equipmentId: id,
      description: 'Dos veces',
      outOfService: false,
    };
    await equipment().reportIssue(fault, await paola(), key);
    await equipment().reportIssue(fault, await paola(), key);
    await expect(
      world.prisma.equipmentIssue.count({
        where: { description: 'Dos veces' },
      }),
    ).resolves.toBe(2);
  });

  describe('a retired machine', () => {
    const faults = async (description: string) => {
      const listed = async (status: 'open' | 'resolved') =>
        (
          await equipment().listIssues(
            { branchId: centro, status, page: 1, pageSize: 100 },
            await paola(),
          )
        ).items.some((issue) => issue.description === description);
      return { open: await listed('open'), resolved: await listed('resolved') };
    };
    const broken = async (number: number, description: string) => {
      const { id } = await equipment().createEquipment(
        { branchId: centro, kind: 'reformer', number },
        await paola(),
      );
      const issue = await equipment().reportIssue(
        { equipmentId: id, description, outOfService: true },
        await paola(),
      );
      return { id, issueId: issue.id };
    };

    it('the open fault of a retired machine stays in the history', async () => {
      const { id } = await broken(31, 'Riel roto');
      await expect(faults('Riel roto')).resolves.toMatchObject({ open: true });
      await equipment().archiveEquipment({ equipmentId: id }, await paola());
      await expect(faults('Riel roto')).resolves.toEqual({
        open: false,
        resolved: true,
      });
    });

    it('a resolved one stays when the machine is retired', async () => {
      const { id, issueId } = await broken(32, 'Resorte flojo');
      await equipment().resolveIssue({ issueId }, await paola());
      await equipment().archiveEquipment({ equipmentId: id }, await paola());
      await expect(faults('Resorte flojo')).resolves.toEqual({
        open: false,
        resolved: true,
      });
    });

    it('damaged stock written off goes to Resueltas', async () => {
      const issue = await stocks().reportStockDamage(
        {
          branchId: centro,
          typeId: balones,
          quantity: 1,
          description: 'Pinchado al fondo',
        },
        await paola(),
      );
      await stocks().writeOffIssue({ issueId: issue.id }, await paola());
      await expect(faults('Pinchado al fondo')).resolves.toEqual({
        open: false,
        resolved: true,
      });
    });
  });
});
