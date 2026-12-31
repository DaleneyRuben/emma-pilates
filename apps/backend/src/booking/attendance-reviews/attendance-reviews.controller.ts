import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
} from '@nestjs/swagger';
import { z } from 'zod';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { parsed, requireId, run } from '../administration/administration-http';
import type { AttendanceReviews } from './prisma-attendance-reviews';

export const attendanceReviews = Symbol('attendanceReviews');

const answers = ['someone_attended', 'nobody_attended'] as const;

export class AttendanceReviewDto {
  @ApiProperty({ format: 'uuid' })
  reviewId!: string;

  @ApiProperty({ format: 'uuid' })
  sessionId!: string;

  @ApiProperty()
  classTypeName!: string;

  @ApiProperty()
  branchName!: string;

  @ApiProperty()
  trainerName!: string;

  @ApiProperty({ format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({
    type: String,
    isArray: true,
    description: 'The Clients the Trainer marked as attended',
  })
  attendedClientNames!: string[];

  @ApiProperty({ format: 'date-time' })
  openedAt!: Date;

  @ApiProperty({
    enum: answers,
    nullable: true,
    description: 'Null while «En revisión»; «Sí vino» or «No vino» after',
  })
  answer!: (typeof answers)[number] | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  decidedAt!: Date | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'What is left to pay if someone attended, when half of the class was already paid; null otherwise',
  })
  halfPaidMissingCentavos!: number | null;
}

export class AttendanceReviewListDto {
  @ApiProperty({ type: AttendanceReviewDto, isArray: true })
  items!: AttendanceReviewDto[];
}

export class AnswerAttendanceReviewDto {
  @ApiProperty({ enum: answers })
  answer!: (typeof answers)[number];
}

const answerSchema = z.object({ answer: z.enum(answers) });

// Staff usability scenario 6 (owner, 2026-12-05): the Administrator's
// «Asistencia por revisar», where she answers «Sí vino» (paid in full) or
// «No vino» (paid the rule's share), and reopens a mistaken answer.
@Controller({ path: 'administrator/attendance-reviews', version: '1' })
@ApiBearerAuth()
export class AttendanceReviewsController {
  constructor(
    @Inject(attendanceReviews)
    private readonly reviews: AttendanceReviews,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get()
  @ApiOperation({ operationId: 'listAttendanceReviews' })
  @ApiOkResponse({ type: AttendanceReviewListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<AttendanceReviewListDto> {
    const principal = await this.authenticate(authorization);
    return { items: await run(() => this.reviews.list(principal)) };
  }

  @Put(':reviewId/answer')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'answerAttendanceReview' })
  @ApiParam({ name: 'reviewId', format: 'uuid' })
  @ApiBody({ type: AnswerAttendanceReviewDto })
  @ApiNoContentResponse()
  async answer(
    @Param('reviewId') reviewId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(reviewId, 'Invalid review identifier');
    const { answer } = parsed(answerSchema.safeParse(body), 'Invalid answer');
    const principal = await this.authenticate(authorization);
    await run(() => this.reviews.answer(id, answer, principal));
  }

  @Post(':reviewId/reopen')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'reopenAttendanceReview' })
  @ApiParam({ name: 'reviewId', format: 'uuid' })
  @ApiNoContentResponse()
  async reopen(
    @Param('reviewId') reviewId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(reviewId, 'Invalid review identifier');
    const principal = await this.authenticate(authorization);
    await run(() => this.reviews.reopen(id, principal));
  }
}
