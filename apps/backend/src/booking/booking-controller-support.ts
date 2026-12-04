import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';
import type { ClassHistoryEntryDto } from './booking.dto';
import type { TrainerScheduleSession } from './trainer-schedule';
import type { TrainerSessionRosterResult } from './trainer-session-roster';
import { commandProblem } from './booking-command-problems';

export const createBookingCommand = Symbol('createBookingCommand');
export const joinWaitlistCommand = Symbol('joinWaitlistCommand');
export const cancelBookingCommand = Symbol('cancelBookingCommand');
export const rescheduleBookingCommand = Symbol('rescheduleBookingCommand');
export const classHistory = Symbol('classHistory');
export const recordAttendanceCommand = Symbol('recordAttendanceCommand');
export const trainerSchedule = Symbol('trainerSchedule');
export const trainerSessionRoster = Symbol('trainerSessionRoster');
export const sessionAvailability = Symbol('sessionAvailability');
export const classesLeftThisWeekQuery = Symbol('classesLeftThisWeekQuery');
/** Her Booking on a class or overlapping it (walkthrough n.º 1). */
export const ownBookingAroundQuery = Symbol('ownBookingAroundQuery');

export type CommandHandler = (
  command: { sessionId: string; clientId?: string },
  principal: AuthenticatedPrincipal,
  idempotencyKey: string,
) => Promise<{ id: string; subscriptionId?: string }>;
export type CancellationCommandHandler = (
  command: { bookingId: string },
  principal: AuthenticatedPrincipal,
) => Promise<void>;
export type RescheduleCommandHandler = (
  command: { bookingId: string; targetSessionId: string },
  principal: AuthenticatedPrincipal,
) => Promise<{ id: string; subscriptionId?: string }>;
export type ClassHistoryHandler = (
  principal: AuthenticatedPrincipal,
  options: { includeAbsences: boolean },
) => Promise<ClassHistoryEntryDto[]>;
export type AttendanceHandler = (
  command: {
    sessionId: string;
    outcomes: { bookingId: string; outcome: 'attended' | 'no_show' }[];
  },
  principal: AuthenticatedPrincipal,
) => Promise<void>;
export type TrainerScheduleHandler = (
  input: { on: Date; includeCancelled: boolean },
  principal: AuthenticatedPrincipal,
) => Promise<TrainerScheduleSession[]>;
export type TrainerSessionRosterHandler = (
  input: { sessionId: string },
  principal: AuthenticatedPrincipal,
) => Promise<TrainerSessionRosterResult>;

export const invalidRequest = (detail: string): BadRequestException =>
  new BadRequestException({ code: 'invalid_request', detail });

// A rule the caller can break answers its stable problem code (BE-024).
export const rethrowAsProblem = (error: unknown): never => {
  const problem = error instanceof Error ? commandProblem(error) : null;
  if (problem !== null) throw problem;
  throw error;
};

const classHistoryQuerySchema = z.object({
  includeAbsences: z.enum(['true', 'false']).optional(),
});

/** Item 11: `includeAbsences=true` adds the no-shows; anything else is refused. */
export const parseClassHistoryQuery = (
  value: unknown,
): { includeAbsences: boolean } | null => {
  const result = classHistoryQuerySchema.safeParse(value ?? {});
  return result.success
    ? { includeAbsences: result.data.includeAbsences === 'true' }
    : null;
};
