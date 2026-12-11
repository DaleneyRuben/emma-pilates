import {
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  type Provider,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import type { PrismaClient } from '../generated/prisma/client';
import { authenticatedPrincipalResolver } from '../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../system-identity/authentication/bearer-principal';
import { TrainerScheduleSessionDto } from './booking.dto';
import { rethrowAsProblem } from './booking-controller-support';
import {
  listTrainerPendingAttendance,
  type TrainerScheduleSession,
} from './trainer-schedule';
import { findTrainerPendingAttendance } from './trainer-schedule-sessions';

export const trainerPendingAttendance = Symbol('trainerPendingAttendance');

type FindPending = (input: {
  trainerStaffMemberId: string;
}) => Promise<TrainerScheduleSession[]>;

// BG-4 (boards E-I01, I14, I14T): «Pendiente de ayer», the Trainer's
// earlier classes still without Attendance.
@Controller({ path: 'trainer/sessions', version: '1' })
@ApiBearerAuth()
export class TrainerPendingAttendanceController {
  constructor(
    @Inject(trainerPendingAttendance)
    private readonly findPending: FindPending,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get('attendance-pending')
  @ApiOperation({ operationId: 'listTrainerPendingAttendance' })
  @ApiOkResponse({ type: TrainerScheduleSessionDto, isArray: true })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<TrainerScheduleSessionDto[]> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    try {
      return await listTrainerPendingAttendance({
        principal,
        findPending: this.findPending,
      });
    } catch (error) {
      return rethrowAsProblem(error);
    }
  }
}

// Wired here so booking.module.ts gains two lines.
export const trainerPendingAttendanceWiring = {
  controllers: [TrainerPendingAttendanceController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: trainerPendingAttendance,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient): FindPending =>
        findTrainerPendingAttendance(prisma),
    },
  ],
};
