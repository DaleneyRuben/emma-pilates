import {
  staffGenders,
  type StaffGenderName,
} from '../../system-identity/authentication/staff-gender';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { StaffPhotoDto } from '../staff/photo/staff-photo.dto';
import type { ClientSubscriptionStatus } from './client-subscription';
import {
  ClientFreezeDto,
  ClientObservedPaymentDto,
  ClientOtherPauseDto,
  ClientPauseDto,
} from './client-subscription-state.dto';

export class UpdateClientProfileDto {
  @ApiProperty({ minLength: 1 })
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  phone!: string | null;
}

const updateClientProfileSchema = z.strictObject({
  name: z.string(),
  phone: z.string().nullable().optional(),
});

export const parseUpdateClientProfile = (
  value: unknown,
): UpdateClientProfileDto | null => {
  const result = updateClientProfileSchema.safeParse(value);
  return result.success
    ? { name: result.data.name, phone: result.data.phone ?? null }
    : null;
};

export const clientSubscriptionStatuses: [
  ClientSubscriptionStatus,
  ...ClientSubscriptionStatus[],
] = ['active', 'expiring_soon', 'expired', 'none'];

// The attached photo's asset id lets a client fetch the photo again when it
// changes; the bytes come from `GET /clients/current/photo` (MOB-020).
export class ClientPhotoDto {
  @ApiProperty({ format: 'uuid' })
  imageAssetId!: string;
}

export class ClientProfileDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty()
  referralCode!: string;

  @ApiPropertyOptional({ type: ClientPhotoDto, nullable: true })
  photo!: ClientPhotoDto | null;
}

export class SetClientPhotoDto {
  @ApiProperty({ format: 'uuid' })
  imageAssetId!: string;
}

const setClientPhotoSchema = z.strictObject({ imageAssetId: z.uuid() });

export const parseSetClientPhoto = (
  value: unknown,
): SetClientPhotoDto | null => {
  const result = setClientPhotoSchema.safeParse(value);
  return result.success ? result.data : null;
};

export class ClientGuestPassDto {
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'The start of the class the Guest Pass was used for; null while it is unused.',
  })
  usedClassStartsAt!: string | null;

  @ApiPropertyOptional({
    example: 'Lucía',
    description: 'Who invited her, «Te invitó Lucía» (walkthrough n.º 19)',
  })
  hostFirstName?: string;

  @ApiPropertyOptional({ example: 'LF', description: "The host's initials" })
  hostInitials?: string;
}

export class ClientInactiveInviteDto {
  @ApiProperty({ example: 'Lucía' })
  hostFirstName!: string;
}

export class ClientSubscriptionSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  planName!: string;

  @ApiProperty({ minimum: 1 })
  originalClassAllowance!: number;

  @ApiProperty({ minimum: 0 })
  remainingClassAllowance!: number;

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      '«Clases extra: 1 · Regalo de bienvenida» when extra classes remain',
  })
  extraClassesLine?: string | null;

  @ApiPropertyOptional({
    type: Number,
    minimum: 0,
    nullable: true,
    deprecated: true,
    description:
      'Deprecated (booking ADR-0016): there is no weekly cap, so it is always absent. Kept for older app builds.',
  })
  classesLeftThisWeek?: number | null;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'Live extra classes (gifts, invitations, courtesies) on top of remainingClassAllowance (walkthrough finding 61).',
  })
  extraClasses?: number;

  @ApiPropertyOptional({
    type: ClientGuestPassDto,
    description:
      'Set when this is a Guest Pass (one free class for an invited friend), not a Plan. Absent on a Plan (walkthrough finding 56).',
  })
  guestPass?: ClientGuestPassDto;
}

export class ClientPreviousPlanDto {
  @ApiProperty({ example: '8 clases' })
  planName!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;
}

export class ClientSubscriptionDto {
  @ApiProperty({ enum: clientSubscriptionStatuses })
  status!: ClientSubscriptionStatus;

  @ApiPropertyOptional({
    description:
      'True when nothing is in force and `subscription` is a paid Plan that starts after today, on its startsOn. `status` is then `active` and `nextSubscription` the same Plan, which builds up to 1.7.0 draw. Absent otherwise.',
  })
  startsLater?: boolean;

  @ApiPropertyOptional({
    type: ClientPreviousPlanDto,
    description:
      'With startsLater: the last Plan that ended before it. Absent when it is her first Plan.',
  })
  previousPlan?: ClientPreviousPlanDto;

  @ApiPropertyOptional({ type: ClientSubscriptionSummaryDto, nullable: true })
  subscription!: ClientSubscriptionSummaryDto | null;

  @ApiPropertyOptional({
    type: ClientSubscriptionSummaryDto,
    nullable: true,
    description:
      'The one future Subscription from an Early Renewal. Absent when there is none.',
  })
  nextSubscription?: ClientSubscriptionSummaryDto | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'The last day her next Plan may start and keep her discount, also after her Plan ended. Absent when she has no discount to keep.',
  })
  founderRenewalDeadline?: string | null;

  @ApiPropertyOptional({
    type: () => ClientFreezeDto,
    nullable: true,
    description:
      'The one Freeze of the current Subscription. Absent when there is none.',
  })
  freeze?: ClientFreezeDto | null;

  @ApiPropertyOptional({
    type: ClientOtherPauseDto,
    isArray: true,
    description:
      'Her other approved pauses that are not over, in the current Plan or the next one, the nearest first. They may come before or after the one in freeze, or be there without it. She cannot book on their days either. Absent when there is none (1.7.0)',
  })
  otherPauses?: ClientOtherPauseDto[];

  @ApiPropertyOptional({
    description:
      'True when the current Plan lasts 90 days or more and has no Freeze yet.',
  })
  canRequestFreeze?: boolean;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'The current Plan still has classes, so a Plan bought now starts after it ends: this is the day after its end, the default, and any day through 27 days later may be chosen (booking ADR-0013). Absent when she chooses from today.',
  })
  renewalStartsOn?: string;

  @ApiPropertyOptional({
    description:
      'True when the current paid Plan has no class left, base or extra, and no class booked, and she can renew it today: Inicio then offers the renewal instead of a booking (1.7.0). Absent otherwise, and for a single class.',
  })
  classesRanOut?: boolean;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'The start of a next plan already queued (bought, or a transfer in review). The app on 1.6.0 caps the days of a Freeze with it (walkthrough finding 51). Absent when none is queued.',
  })
  queuedPlanStartsOn?: string;

  @ApiPropertyOptional({
    description:
      'True when an approved Freeze moves the queued plan by its days, so queuedPlanStartsOn does not cap them: the new start is queuedPlanStartsOn plus the days (1.7.0). Absent when that plan is a courtesy, which nothing moves',
  })
  freezeMovesNextPlan?: boolean;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    isArray: true,
    description:
      'While she may ask for a Freeze: the days from today on that the studio closed and already gave back. A Freeze never adds one, and no plan ends on one (booking ADR-0024). Absent when there is none',
  })
  closedDays?: string[];

  @ApiPropertyOptional({
    type: ClientInactiveInviteDto,
    description:
      "With no Plan ever: she registered with a Client's code that gave her no free class, because that host has no paid Plan (walkthrough n.º 22). Absent otherwise.",
  })
  inactiveInvite?: ClientInactiveInviteDto;

  @ApiPropertyOptional({
    type: ClientPauseDto,
    description:
      'Follow-up 331: an Observation holds the current Plan; she cannot book until it is regularized. Absent otherwise.',
  })
  pause?: ClientPauseDto;

  @ApiPropertyOptional({
    type: ClientObservedPaymentDto,
    isArray: true,
    description:
      'Her observed Payments that do not hold the current Plan: the one of her next Plan, or of a Plan already over. She sends the new receipt the same way. Absent when there is none',
  })
  otherObservedPayments?: ClientObservedPaymentDto[];

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'Follow-up 331: the expired Plan ended because its sale was voided on this date. Absent otherwise.',
  })
  voidedOn?: string;
}

export class PlanDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: [30, 60, 90] })
  durationDays!: number;

  @ApiProperty({
    type: Number,
    enum: [3, 4],
    nullable: true,
    deprecated: true,
    description:
      'Deprecated (booking ADR-0016): there is no weekly cap, so it is always null. Kept for older app builds.',
  })
  weeklyClassCap!: number | null;

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    maximum: 7,
    nullable: true,
    description:
      'Classes a week the Plan recommends, shown as advice and never enforced (booking ADR-0016)',
  })
  recommendedWeeklyClasses?: number | null;

  @ApiPropertyOptional({
    type: String,
    maxLength: 20,
    nullable: true,
    description: 'A short label on the Plan card, such as «Ideal para empezar»',
  })
  badge?: string | null;

  @ApiProperty({
    enum: [1, 2, 3],
    deprecated: true,
    description: 'durationDays / 30, for builds that still read months',
  })
  durationMonths!: number;

  @ApiProperty({ minimum: 1 })
  classAllowance!: number;

  @ApiProperty({ minimum: 0, description: 'Money Amount in BOB centavos' })
  priceCentavos!: number;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'List price when priceCentavos is a founder discount. Absent otherwise, so older builds ignore it.',
  })
  listPriceCentavos?: number;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 10,
    description:
      'Launch-price places left, present only on a discounted Plan when 10 or fewer remain (BKM-019). Absent otherwise.',
  })
  launchPlacesLeft?: number;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'priceCentavos holds for a start up to this day; a later one pays listPriceCentavos. Absent when every day she may choose keeps the discount.',
  })
  discountStartsBy?: string;
}

export class BranchDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  address!: string;
}

export class ClassTypeDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({
    minimum: 1,
    deprecated: true,
    description:
      'A Class Type has no duration: on a Session it is that Session’s length; in the catalog it is always 60. Read the Session’s startsAt and endsAt instead.',
  })
  durationMinutes!: number;
}

export class SessionOwnBookingDto {
  @ApiProperty({
    enum: ['this_class', 'overlapping'],
    description:
      '`this_class`: she booked this class; `overlapping`: another class of hers at that time',
  })
  relation!: 'this_class' | 'overlapping';

  @ApiProperty({ format: 'uuid' })
  bookingId!: string;

  @ApiProperty({ example: 'Mat Pilates' })
  classTypeName!: string;

  @ApiProperty({ format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ format: 'date-time' })
  endsAt!: Date;
}

export class SessionDetailDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: BranchDto })
  branch!: BranchDto;

  @ApiProperty({ type: ClassTypeDto })
  classType!: ClassTypeDto;

  @ApiProperty()
  trainerName!: string;

  @ApiProperty({
    type: StaffPhotoDto,
    nullable: true,
    description:
      'The Trainer photo (FIX-041), null while her initials stand in',
  })
  trainerPhoto!: StaffPhotoDto | null;

  @ApiProperty({
    enum: staffGenders,
    description: 'How the Trainer’s Role reads (FIX-081)',
  })
  trainerGender!: StaffGenderName;

  @ApiProperty({ format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ format: 'date-time' })
  endsAt!: Date;

  @ApiProperty({ minimum: 1 })
  capacity!: number;

  @ApiProperty({ minimum: 0 })
  bookedCount!: number;

  @ApiProperty({ minimum: 0 })
  availableSeats!: number;

  @ApiProperty({ minimum: 0 })
  waitlistCount!: number;

  @ApiPropertyOptional({
    type: Number,
    minimum: 0,
    nullable: true,
    deprecated: true,
    description:
      'Deprecated (booking ADR-0016): there is no weekly cap, so it is always absent. Kept for older app builds.',
  })
  classesLeftThisWeek?: number | null;

  @ApiPropertyOptional({
    type: SessionOwnBookingDto,
    nullable: true,
    description:
      'For a Client: her Booking on this class or overlapping it (walkthrough n.º 1, the rule a Booking is refused with); null when none. Absent for Staff.',
  })
  yourBooking?: SessionOwnBookingDto | null;
}
