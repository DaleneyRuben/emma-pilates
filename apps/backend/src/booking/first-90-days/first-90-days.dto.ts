import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  contactAlertReasons,
  type ContactAlertReason,
} from './first-90-days-alerts';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import type { ContactAlertItem } from './list-contact-alerts';

// Staff usability 4.1: the plan reasons travel in `planReasons`, so the
// 1.5.0 Staff app reads `reasons` with only the values it knows.
const planReasonValues = [
  'plan_ends_within_5_days',
  'plan_expired_not_renewed',
] as const;
type PlanReason = (typeof planReasonValues)[number];
const earlyReasonValues = contactAlertReasons.filter(
  (reason): reason is Exclude<ContactAlertReason, PlanReason> =>
    !(planReasonValues as readonly string[]).includes(reason),
);
type EarlyReason = (typeof earlyReasonValues)[number];
const isPlanReason = (reason: ContactAlertReason): reason is PlanReason =>
  (planReasonValues as readonly string[]).includes(reason);

export class ContactAlertItemDto {
  @ApiProperty({ format: 'uuid' })
  clientId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'Her photo (FIX-041), null while her initials stand in',
  })
  photo!: ClientPhotoDto | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({
    format: 'date',
    description: 'Start Date of the first real Plan, Bolivia civil date',
  })
  startedOn!: string;

  @ApiPropertyOptional({
    description:
      'Still in her first 90 days: her reason goes after «Nueva». Older builds ignore it (1.7.0)',
  })
  isNew?: boolean;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'End Date of her latest real Plan, for «Su plan vence…» (staff usability 4.1). Older builds ignore it.',
  })
  planEndsOn?: string | null;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'Classes she can still book, extra ones too: with none, the message is about renewing. Older builds ignore it.',
  })
  classesLeft?: number;

  @ApiPropertyOptional({
    description:
      'The team noted that she does not want promotions: nothing is written to her about a plan that ended. Older builds ignore it.',
  })
  promotionsRefused?: boolean;

  @ApiProperty({
    enum: earlyReasonValues,
    isArray: true,
    description:
      'Her first-90-days reasons; empty when only a plan reason lists her',
  })
  reasons!: EarlyReason[];

  @ApiPropertyOptional({
    enum: planReasonValues,
    isArray: true,
    description:
      'Her plan reasons (staff usability 4.1). Older builds ignore them',
  })
  planReasons?: PlanReason[];
}

const civil = (date: Date) => date.toISOString().slice(0, 10);

export const toContactAlertItemDto = (
  item: ContactAlertItem,
): ContactAlertItemDto => ({
  clientId: item.clientId,
  name: item.name,
  photo: item.photo,
  phone: item.phone,
  startedOn: civil(item.startedOn),
  isNew: item.isNew,
  planEndsOn: item.planEndsOn === null ? null : civil(item.planEndsOn),
  classesLeft: item.classesLeft,
  promotionsRefused: item.promotionsRefused,
  reasons: item.reasons.filter(
    (reason): reason is EarlyReason => !isPlanReason(reason),
  ),
  planReasons: item.reasons.filter(isPlanReason),
});

export class ContactAlertListDto {
  @ApiProperty({ type: ContactAlertItemDto, isArray: true })
  items!: ContactAlertItemDto[];

  @ApiProperty({ minimum: 0 })
  totalItems!: number;
}
