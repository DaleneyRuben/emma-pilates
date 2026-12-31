import type {
  AdminEvaluationDto,
  AdministratorRosterBookingDto,
  AdministratorSessionRosterDto,
  AttendanceReviewDto,
  BranchEquipmentDto,
  CashTodayDto,
  ContactAlertItemDto,
  DayOffDto,
  FirstClassItemDto,
  FirstClassListDto,
  LoggedClientContactDto,
  NotificationDto,
  PayStatementLineDto,
  SaleMistakeStateDto,
  TrainerRosterBookingDto,
  UnfinishedPurchaseDto,
} from "@pilates/api-contracts";

/**
 * Shared builders for the DTO fields and types the staff usability backend
 * (PR #445) added. Phase 1 specs build on these instead of editing the older
 * fixture files; each takes overrides for what a case changes.
 */

type StaffFixtureRole = "trainer" | "assistant" | "nutritionist" | "coordinator" | "administrator";

/** `GET /api/v1/staff-members/current` for a role. */
export const staffMember = (
  role: StaffFixtureRole,
  name: string,
  branches: { id: string; name: string }[] = [],
) => ({
  id: `staff-${role}`,
  name,
  email: `${role}@example.com`,
  phone: null,
  role,
  branches,
});

const noon = "2026-12-10T16:00:00.000Z";

/** E-K01: a Para contactar row, with the plan fields (4.1) empty by default. */
export const contactAlert = (
  overrides: Partial<ContactAlertItemDto> = {},
): ContactAlertItemDto => ({
  clientId: "client-carla",
  name: "Carla Mendoza",
  photo: null,
  phone: "+591 70011005",
  startedOn: "2026-11-20",
  planEndsOn: null,
  reasons: ["no_booking_7_days"],
  planReasons: [],
  ...overrides,
});

/** A trainer roster row; `arrived` is reception's «Llegó» (3.1). */
export const trainerRosterBooking = (
  overrides: Partial<TrainerRosterBookingDto> = {},
): TrainerRosterBookingDto => ({
  bookingId: "booking-1",
  clientName: "Lucía Fernández",
  clientPhoto: null,
  classNumber: 5,
  arrived: false,
  ...overrides,
});

/** An Administrator/Assistant roster row; `arrivedAt` is set once she «Llegó». */
export const rosterBooking = (
  overrides: Partial<AdministratorRosterBookingDto> = {},
): AdministratorRosterBookingDto => ({
  bookingId: "booking-1",
  clientId: "client-lucia",
  clientName: "Lucía Fernández",
  clientPhoto: null,
  attendanceOutcome: null,
  classNumber: 5,
  founder: false,
  arrivedAt: null,
  ...overrides,
});

export const sessionRoster = (
  bookings: AdministratorRosterBookingDto[] = [rosterBooking()],
  overrides: Partial<AdministratorSessionRosterDto> = {},
): AdministratorSessionRosterDto => ({
  sessionId: "session-1",
  bookings,
  waitlist: [],
  ...overrides,
});

/** E-S04: the Assistant counts blind until the day is closed (3.5). */
export const cashToday = (overrides: Partial<CashTodayDto> = {}): CashTodayDto => ({
  branchId: "branch-centro",
  businessDate: "2026-12-10",
  expectedCentavos: 0,
  cashPaymentCount: 0,
  voidedCashCentavos: 0,
  blindCount: false,
  close: null,
  ...overrides,
});

/** E-H14/H15: an evaluation of the day, «Pagada» or «Incluida» (2.1). */
export const adminEvaluation = (
  overrides: Partial<AdminEvaluationDto> = {},
): AdminEvaluationDto => ({
  evaluationId: "evaluation-1",
  clientName: "Mariana López",
  clientPhoto: null,
  nutritionistStaffMemberId: "staff-nutritionist",
  nutritionistName: "Gabriela Suárez",
  branchId: "branch-centro",
  branchName: "Centro",
  startsAt: "2026-12-14T14:00:00.000Z",
  endsAt: "2026-12-14T14:45:00.000Z",
  kind: "first",
  coverage: "paid",
  ...overrides,
});

/** E-D41: a class the Trainer marked with nobody arrived at reception. */
export const attendanceReview = (
  overrides: Partial<AttendanceReviewDto> = {},
): AttendanceReviewDto => ({
  reviewId: "review-1",
  sessionId: "session-1",
  classTypeName: "Mat Pilates",
  branchName: "Achumani",
  trainerName: "Daniela Ortiz",
  startsAt: "2026-12-09T12:00:00.000Z",
  attendedClientNames: ["Lucía Fernández", "Carla Mendoza"],
  openedAt: "2026-12-09T13:30:00.000Z",
  answer: null,
  decidedAt: null,
  halfPaidMissingCentavos: null,
  ...overrides,
});

/** E-N11a/D44: a Nutritionist's days off, pending by default. */
export const dayOff = (overrides: Partial<DayOffDto> = {}): DayOffDto => ({
  dayOffId: "day-off-1",
  nutritionistStaffMemberId: "staff-nutritionist",
  nutritionistName: "Gabriela Suárez",
  startsOn: "2026-12-14",
  endsOn: "2026-12-16",
  reason: "Viaje familiar",
  state: "pending",
  bookedEvaluations: 0,
  rejectionReason: null,
  decidedAt: null,
  ...overrides,
});

/** E-K04/C16: a logged contact. */
export const loggedContact = (
  overrides: Partial<LoggedClientContactDto> = {},
): LoggedClientContactDto => ({
  contactId: "contact-1",
  outcome: "will_renew",
  note: null,
  contactedAt: noon,
  contactedByName: "Carolina Rivas",
  ...overrides,
});

/** E-P08a/D43: a sale's mistake report, or none. */
export const saleMistakeState = (
  report: SaleMistakeStateDto["report"] = null,
): SaleMistakeStateDto => ({ report });

/** E-I17/H06: the equipment of a Branch picked from Perfil. */
export const branchEquipment = (
  overrides: Partial<BranchEquipmentDto> = {},
): BranchEquipmentDto => ({ branchId: "branch-centro", types: [], ...overrides });

/** E-M12: the pay lines the batch added (Bs 0 until attendance is saved or reviewed). */
export const payLine = (
  kind: PayStatementLineDto["kind"],
  overrides: Partial<PayStatementLineDto> = {},
): PayStatementLineDto => ({
  kind,
  detail: "Mat Pilates · vie 27 nov, 08:00",
  amountCentavos: 0,
  ...overrides,
});

/** The notices the batch added, with the destination the backend writes. */
const newNotices = {
  attendance_reminder: {
    category: "reminder",
    title: "Falta tomar asistencia",
    message: "Falta tomar asistencia de Mat Pilates del vie 27 nov, 08:00.",
    destinationType: "trainer_schedule",
    destinationId: "session-1",
  },
  attendance_review: {
    category: "announcement",
    title: "Asistencia por revisar",
    message: "Daniela marcó asistencia en Mat Pilates del mié 9 dic, 08:00.",
    destinationType: "attendance_review",
    destinationId: "session-1",
  },
  day_off_requested: {
    category: "announcement",
    title: "Días libres por aprobar",
    message: "Gabriela Suárez pidió días libres del 14 al 16 dic.",
    destinationType: "day_off",
    destinationId: "day-off-1",
  },
  day_off_approved: {
    category: "announcement",
    title: "Días libres aprobados",
    message: "Tus días libres del 14 al 16 dic están aprobados.",
    destinationType: "day_off",
    destinationId: "day-off-1",
  },
  day_off_rejected: {
    category: "announcement",
    title: "Días libres rechazados",
    message: "No se aprobaron tus días libres del 14 al 16 dic.",
    destinationType: "day_off",
    destinationId: "day-off-1",
  },
  sale_mistake_reported: {
    category: "subscription_payment",
    title: "Venta con error",
    message: "Avisaron un error en la venta a Lucía Fernández: monto equivocado",
    destinationType: "payment",
    destinationId: "payment-1",
  },
} as const;

export type NewNoticeType = keyof typeof newNotices;

export const notice = (
  type: NewNoticeType,
  overrides: Partial<NotificationDto> = {},
): NotificationDto => ({
  id: `notice-${type}`,
  type,
  createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
  readAt: null,
  ...newNotices[type],
  ...overrides,
});

/** `GET /api/v1/notifications` with these notices. */
export const noticePage = (items: NotificationDto[]) => ({
  items,
  hasMore: false,
  nextCursor: null,
});

/** Booking ADR-0020: a Client who chose a Plan and did not send her receipt. */
export const unfinishedPurchase = (
  overrides: Partial<UnfinishedPurchaseDto> = {},
): UnfinishedPurchaseDto => ({
  purchaseIntentId: "intent-brenda",
  clientId: "client-brenda",
  name: "Brenda Aliaga",
  photo: null,
  phone: "+591 70000021",
  classAllowance: 12,
  amountDueCentavos: 69_700,
  hasReceipt: true,
  expiresAt: "2026-12-23T23:35:00.000Z",
  open: true,
  contactable: true,
  holdsFounderPlace: true,
  ...overrides,
});

/** «Primera clase»: a guest who missed it, until said otherwise. */
export const firstClassItem = (overrides: Partial<FirstClassItemDto> = {}): FirstClassItemDto => ({
  attended: false,
  classTypeName: "Reformer",
  clientId: "client-abril",
  hostName: "Mariana Quiroga",
  name: "Abril Salinas",
  origin: "guest",
  phone: "+591 70000031",
  photo: null,
  startsAt: "2026-11-26T14:00:00.000Z",
  trainerName: "Daniela Ortiz",
  ...overrides,
});

export const firstClassList = (
  items: readonly FirstClassItemDto[],
  month = { bought: 3, came: 6, withoutPlan: 3 },
): FirstClassListDto => ({
  came: items.filter((item) => item.attended),
  missed: items.filter((item) => !item.attended),
  month,
  totalItems: items.length,
});
