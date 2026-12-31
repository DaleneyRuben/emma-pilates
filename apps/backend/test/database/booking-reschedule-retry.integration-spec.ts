import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import request from 'supertest';
import { App } from 'supertest/types';
import { BookingRescheduleController } from '../../src/booking/booking.controller';
import { rescheduleBookingCommand } from '../../src/booking/booking-controller-support';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { PrismaClient } from '../../src/generated/prisma/client';
import { configureApplication } from '../../src/http/configure-application';
import { ProblemDetailsFilter } from '../../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { bookingClock, createFixture } from './booking-command-test-support';
import {
  startDatabaseTestContext,
  type DatabaseTestContext,
} from './database-test-context';

describe('moving a Booking twice with one key', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let principal: AuthenticatedPrincipal;
  const hours = (n: number) => new Date(bookingClock.getTime() + n * 3_600_000);

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
    const moves = new PrismaBookingCommands(prisma, () => hours(3));
    const module = await Test.createTestingModule({
      controllers: [BookingRescheduleController],
      providers: [
        {
          provide: rescheduleBookingCommand,
          useValue: (
            command: { bookingId: string; targetSessionId: string },
            who: AuthenticatedPrincipal,
          ) => moves.reschedule(command, who),
        },
        {
          provide: authenticatedPrincipalResolver,
          useValue: () => Promise.resolve(principal),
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
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('repeating the change with the same key answers the first one', async () => {
    const mover = await createFixture(prisma, {
      now: bookingClock,
      startsAt: hours(4),
    });
    const target = await createFixture(prisma, {
      now: bookingClock,
      startsAt: hours(6),
    });
    principal = {
      accountId: mover.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client', clientId: mover.clientId },
    };
    const booking = await new PrismaBookingCommands(
      prisma,
      () => bookingClock,
    ).create({ sessionId: mover.sessionId }, principal);
    const key = randomUUID();
    const confirm = () =>
      request(app.getHttpServer())
        .post(`/api/v1/bookings/${booking.id}/reschedule`)
        .set('Authorization', `Bearer ${'a'.repeat(43)}`)
        .set('Idempotency-Key', key)
        .send({ targetSessionId: target.sessionId });

    const first = await confirm();
    // Control: the change was made, once.
    expect(first.status).toBe(201);
    const second = await confirm();
    await expect(
      prisma.booking.count({
        where: { clientId: mover.clientId, state: 'BOOKED' },
      }),
    ).resolves.toBe(1);
    expect([second.status, second.body]).toEqual([201, first.body]);
  });
});
