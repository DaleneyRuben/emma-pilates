import type { Prisma, PrismaClient } from '../generated/prisma/client';
import { currentStoreReviewScope } from './store-review-scope';

// AFT-039 (ADR-0114): the wall between the studio and the hidden «Sede
// Revisión». Every top-level read and update of a model below gets the
// current scope's condition, so a by-id lookup across the wall finds nothing
// and answers the same not-found a missing id gets. Nested includes are not
// filtered; they follow a row that already passed the wall.
const reviewAccount = (review: boolean) =>
  review
    ? { account: { is: { storeReview: true } } }
    : { NOT: { account: { is: { storeReview: true } } } };

const client = (review: boolean): Prisma.ClientWhereInput =>
  reviewAccount(review);
const staff = (review: boolean): Prisma.StaffMemberWhereInput =>
  reviewAccount(review);
const branch = (review: boolean): Prisma.BranchWhereInput => ({
  storeReview: review,
});
const session = (review: boolean): Prisma.SessionWhereInput => ({
  branch: branch(review),
});

const filters = {
  Branch: branch,
  Session: session,
  SessionSchedule: (r): Prisma.SessionScheduleWhereInput => ({
    branch: branch(r),
  }),
  AvailabilityBlock: (r): Prisma.AvailabilityBlockWhereInput => ({
    branch: branch(r),
  }),
  EvaluationSlot: (r): Prisma.EvaluationSlotWhereInput => ({
    branch: branch(r),
  }),
  BranchWhatsappNumber: (r): Prisma.BranchWhatsappNumberWhereInput => ({
    branch: branch(r),
  }),
  StudioClosure: (r): Prisma.StudioClosureWhereInput => ({
    branch: branch(r),
  }),
  CashClose: (r): Prisma.CashCloseWhereInput => ({ branch: branch(r) }),
  CashCloseExplanation: (r): Prisma.CashCloseExplanationWhereInput => ({
    cashClose: { branch: branch(r) },
  }),
  Booking: (r): Prisma.BookingWhereInput => ({ session: session(r) }),
  WaitlistEntry: (r): Prisma.WaitlistEntryWhereInput => ({
    session: session(r),
  }),
  AttendanceReview: (r): Prisma.AttendanceReviewWhereInput => ({
    session: session(r),
  }),
  Client: client,
  StaffMember: staff,
  Evaluation: (r): Prisma.EvaluationWhereInput => ({ client: client(r) }),
  Payment: (r): Prisma.PaymentWhereInput => ({ client: client(r) }),
  Subscription: (r): Prisma.SubscriptionWhereInput => ({ client: client(r) }),
  PurchaseIntent: (r): Prisma.PurchaseIntentWhereInput => ({
    client: client(r),
  }),
  Freeze: (r): Prisma.FreezeWhereInput => ({ client: client(r) }),
  HealthPause: (r): Prisma.HealthPauseWhereInput => ({ client: client(r) }),
  FounderMembership: (r): Prisma.FounderMembershipWhereInput => ({
    client: client(r),
  }),
  ClientAcquisition: (r): Prisma.ClientAcquisitionWhereInput => ({
    client: client(r),
  }),
  ContactAlert: (r): Prisma.ContactAlertWhereInput => ({ client: client(r) }),
  ClientContact: (r): Prisma.ClientContactWhereInput => ({ client: client(r) }),
  LifecycleMessage: (r): Prisma.LifecycleMessageWhereInput => ({
    client: client(r),
  }),
  AllowanceAdjustment: (r): Prisma.AllowanceAdjustmentWhereInput => ({
    client: client(r),
  }),
  OwedCampaignClass: (r): Prisma.OwedCampaignClassWhereInput => ({
    client: client(r),
  }),
  CreditLedgerEntry: (r): Prisma.CreditLedgerEntryWhereInput => ({
    client: client(r),
  }),
  CreditReservation: (r): Prisma.CreditReservationWhereInput => ({
    client: client(r),
  }),
  ClientPromotionsConsent: (r): Prisma.ClientPromotionsConsentWhereInput => ({
    client: client(r),
  }),
  Referral: (r): Prisma.ReferralWhereInput => ({
    referrer: client(r),
    referred: client(r),
  }),
  GuestPass: (r): Prisma.GuestPassWhereInput => ({
    host: client(r),
    friend: client(r),
  }),
  // A reviewer's «Enviar comentarios» never reaches the Administrators.
  Feedback: (r): Prisma.FeedbackWhereInput => ({
    account: { is: { storeReview: r } },
  }),
  PaymentMistakeReport: (r): Prisma.PaymentMistakeReportWhereInput => ({
    payment: { client: client(r) },
  }),
  ReferralCode: (r): Prisma.ReferralCodeWhereInput =>
    r
      ? { OR: [{ client: client(true) }, { staffMember: staff(true) }] }
      : {
          NOT: {
            OR: [{ client: client(true) }, { staffMember: staff(true) }],
          },
        },
  PayStatement: (r): Prisma.PayStatementWhereInput => ({
    staffMember: staff(r),
  }),
  SalaryPayment: (r): Prisma.SalaryPaymentWhereInput => ({
    staffMember: staff(r),
  }),
  StaffSalary: (r): Prisma.StaffSalaryWhereInput => ({
    staffMember: staff(r),
  }),
  StaffPayoutQr: (r): Prisma.StaffPayoutQrWhereInput => ({
    staffMember: staff(r),
  }),
  NutritionistDayOff: (r): Prisma.NutritionistDayOffWhereInput => ({
    nutritionist: staff(r),
  }),
} satisfies Partial<Record<Prisma.ModelName, (review: boolean) => object>>;

const walledOperations = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
  'update',
  'updateMany',
  'updateManyAndReturn',
]);

type Where = { AND?: unknown } & Record<string, unknown>;

// The model's condition for the current scope, or none.
export const storeReviewCondition = (model: string): object | null => {
  const scope = currentStoreReviewScope();
  const filter = (filters as Record<string, (r: boolean) => object>)[model];
  if (scope === 'all' || filter === undefined) return null;
  return filter(scope === 'review');
};

// Keeps unique fields at the top level, so findUnique still accepts it.
export const withStoreReviewCondition = (
  where: Where | undefined,
  condition: object,
): Where => {
  const and = where?.AND;
  const existing: unknown[] =
    and === undefined ? [] : Array.isArray(and) ? (and as unknown[]) : [and];
  return { ...(where ?? {}), AND: [...existing, condition] };
};

export const isolateStoreReview = (prisma: PrismaClient): PrismaClient =>
  prisma.$extends({
    name: 'store-review-isolation',
    query: {
      $allModels: {
        $allOperations({ model, operation, args, query }) {
          const condition = walledOperations.has(operation)
            ? storeReviewCondition(model)
            : null;
          if (condition === null) return query(args);
          const scoped = args as { where?: Where };
          return query({
            ...scoped,
            where: withStoreReviewCondition(scoped.where, condition),
          } as typeof args);
        },
      },
    },
  }) as unknown as PrismaClient;
