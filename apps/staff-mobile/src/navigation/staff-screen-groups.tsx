import type { ComponentType } from "react";

import { AttendanceReviewScreen } from "../administrator/attendance-review-screen";
import { AttendanceReviewsScreen } from "../administrator/attendance-reviews-screen";
import { CancelClassScreen } from "../administrator/cancel-class-screen";
import { CancelSessionScreen } from "../administrator/cancel-session-screen";
import { DaysOffRequestScreen } from "../administrator/days-off-request-screen";
import { FreezesScreen } from "../administrator/freezes-screen";
import { ReviewFreezeScreen } from "../administrator/review-freeze-screen";
import { SaleMistakeScreen } from "../administrator/sale-mistake-screen";
import { AssistantRescheduleScreen } from "../assistant/assistant-reschedule-screen";
import { AssistantSessionDetailScreen } from "../assistant/assistant-session-detail-screen";
import { BrowseSessionsScreen } from "../assistant/browse-sessions-screen";
import { ClientBookingsScreen } from "../assistant/client-bookings-screen";
import { ClientHistoryScreen } from "../assistant/client-history-screen";
import { ClientOverviewScreen } from "../assistant/client-overview-screen";
import { ClientSearchScreen } from "../assistant/client-search-screen";
import { ConfirmCashPaymentScreen } from "../assistant/confirm-cash-payment-screen";
import { NewClientScreen } from "../assistant/new-client-screen";
import { SelectPlanScreen } from "../assistant/select-plan-screen";
import { TodayScreen } from "../assistant/today-screen";
import { CashCloseScreen } from "../cash-close/cash-close-screen";
import { CommentScreen } from "../comments/comment-screen";
import { CommentsScreen } from "../comments/comments-screen";
import { ClientContactsScreen } from "../coordinator/client-contacts-screen";
import { ContactListScreen } from "../coordinator/contact-list-screen";
import { CoordinatorHomeScreen } from "../coordinator/coordinator-home-screen";
import { EquipmentFaultScreen } from "../equipment-faults/equipment-fault-screen";
import { EquipmentFaultsScreen } from "../equipment-faults/equipment-faults-screen";
import { FaultBranchPickerScreen } from "../faults/fault-branch-picker-screen";
import { ViewAsScreen } from "../impersonation/view-as-screen";
import { InvoiceScreen } from "../invoices/invoice-screen";
import { InvoicesScreen } from "../invoices/invoices-screen";
import type { StaffRole } from "../notifications/notification-destinations";
import { AvailabilityBlockFormScreen } from "../nutritionist/availability-block-form-screen";
import { AvailabilityScreen } from "../nutritionist/availability-screen";
import { NutritionistAgendaScreen } from "../nutritionist/nutritionist-agenda-screen";
import { RequestDaysOffScreen } from "../nutritionist/request-days-off-screen";
import { MonthEarningsScreen } from "../profile/earnings/month-earnings-screen";
import { PayGroupScreen } from "../profile/pay-group-screen";
import { PaidEvaluationsScreen } from "../profile/paid-evaluations-screen";
import { PayStatementScreen } from "../profile/pay-statement-screen";
import { PayoutQrScreen } from "../profile/payout-qr/payout-qr-screen";
import { StaffChangePasswordScreen } from "../profile/staff-change-password-screen";
import { StaffFeedbackScreen } from "../profile/staff-feedback-screen";
import { StaffNotificationsScreen } from "../profile/staff-notifications-screen";
import { StaffPayScreen } from "../profile/staff-pay-screen";
import { StaffProfileScreen } from "../profile/staff-profile-screen";
import { StaffReferralCodeScreen } from "../profile/staff-referral-code-screen";
import { ClassRosterScreen } from "../schedule/class-roster-screen";
import { EvaluationDetailScreen } from "../schedule/evaluation-detail-screen";
import { ScheduleScreen } from "../schedule/schedule-screen";
import { ReportFaultScreen } from "../trainer/report-fault-screen";
import { TrainerAgendaScreen } from "../trainer/trainer-agenda-screen";
import { TrainerRosterScreen } from "../trainer/trainer-roster-screen";
import { administratorPaymentsScreens } from "./administrator-payments-screens";
import { grantPauseScreens, healthPauseScreens } from "./health-pause-screens";
import type { StaffTabIconName } from "./staff-tab-icon";

// Each screen reads its own `route.params`; the stacks only list them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Screens = Record<string, ComponentType<any>>;

// Design follow-up 254 § 3 (owner, 2026-11-06): the bar stays while browsing
// and hides only inside these tasks, which end on a button at the bottom.
export const taskRoutes: ReadonlySet<string> = new Set([
  // Registrar pago
  "SelectPlan",
  "ConfirmCashPayment",
  // Reservar para… and Reprogramar
  "BrowseSessions",
  "SessionDetail",
  "Reschedule",
  "NewClient",
  // Cerrar caja when the Administrator opens it from Pagos
  "CashClose",
  "CancelClass",
  "CancelSession",
  "ReviewPayment",
  "ReviewFreeze",
  // Follow-up 347: the steps of a health pause draw no tab bar.
  "HealthPause",
  "HealthPauseReview",
  "HealthPauseDetail",
  "ChangeHealthPause",
  // E-D32: paying a salary ends on «Marcar como pagado».
  "PaySalary",
  "SalaryLines",
  "SalaryPayoutQr",
  "Invoice",
  "ChangePassword",
  "Feedback",
  "Comment",
  "ReferralCode",
  "PayoutQr",
  "ReportFault",
  "AvailabilityBlockForm",
  "ViewAs",
  // Redesign round 2: their boards draw no tab bar (E-I17, N11, D41, D41a,
  // D43, D44, H15).
  "FaultBranchPicker",
  "RequestDaysOff",
  "AttendanceReviews",
  "AttendanceReview",
  "DaysOffRequest",
  "SaleMistake",
  "EvaluationDetail",
]);

// Perfil and what opens from it, the same for every role (S23, S20, S27).
const profileScreens = {
  Profile: StaffProfileScreen,
  Notifications: StaffNotificationsScreen,
  ChangePassword: StaffChangePasswordScreen,
  Feedback: StaffFeedbackScreen,
  ReferralCode: StaffReferralCodeScreen,
  // FIX-072: «Mi QR de cobro», for every role.
  PayoutQr: PayoutQrScreen,
};
// E-I17/H06: the Trainer and the Assistant report a fault from Perfil too.
const faultReportScreens = {
  FaultBranchPicker: FaultBranchPickerScreen,
  ReportFault: ReportFaultScreen,
};

// A Client's file and everything reached from it (S05–S10, S21, S22).
const clientScreens = {
  ClientSearch: ClientSearchScreen,
  NewClient: NewClientScreen,
  ClientOverview: ClientOverviewScreen,
  BrowseSessions: BrowseSessionsScreen,
  SessionDetail: AssistantSessionDetailScreen,
  ClientBookings: ClientBookingsScreen,
  Reschedule: AssistantRescheduleScreen,
  ClientHistory: ClientHistoryScreen,
  Notifications: StaffNotificationsScreen,
  // FIX-044: «Facturas por subir» opens from Clientas for the Assistant and
  // the Administrator, and from Inicio for the Coordinator.
  Invoices: InvoicesScreen,
  Invoice: InvoiceScreen,
  // E-C16: her contact history, from the file's «Contactos» card.
  ClientContacts: ClientContactsScreen,
};
// E-K06: the Coordinator's «Facturas por subir» opens from her Inicio only.
const { Invoices: _invoices, ...coordinatorClientScreens } = clientScreens;
// Redesign round 2 (decision 1.5): the Coordinator sells too.
const sellingScreens = {
  SelectPlan: SelectPlanScreen,
  ConfirmCashPayment: ConfirmCashPaymentScreen,
};
// Finding 111 and E2 B: a statement opens from «Historial» over the tab bar,
// and each of its concepts opens by day.
const payScreens = {
  MyPay: StaffPayScreen,
  PayStatement: PayStatementScreen,
  // Follow-up 339a: «Lo que ganaste por mes», from Mis pagos; `{ month?: "YYYY-MM" }`.
  MonthEarnings: MonthEarningsScreen,
  // R19: a Nutritionist's paid Evaluations of a week or a month.
  PaidEvaluations: PaidEvaluationsScreen,
  PayGroup: PayGroupScreen,
};
const cancelClassScreens = { CancelClass: CancelClassScreen, CancelSession: CancelSessionScreen };
// Owner, 2026-11-28 (placement A): the equipment faults.
const equipmentFaultScreens = {
  EquipmentFaults: EquipmentFaultsScreen,
  EquipmentFault: EquipmentFaultScreen,
};
// E-H12/H13 (a class) and E-H15 (an evaluation) open from Horario.
const scheduleScreens = { Schedule: ScheduleScreen, ClassRoster: ClassRosterScreen };

export type StaffTab = {
  name: string;
  title: string;
  icon: StaffTabIconName;
  /** The stack's first screen, where the tab opens. */
  root: string;
  screens: Screens;
  /** E-K06: the Coordinator's Inicio carries the Para contactar count. */
  contactsBadge?: true;
};

const tab = (
  name: string,
  title: string,
  icon: StaffTabIconName,
  screens: Screens,
  extra: Partial<StaffTab> = {},
): StaffTab => ({ name, title, icon, root: Object.keys(screens)[0] ?? "", screens, ...extra });

const payTab = tab("PayTab", "Mis pagos", "pay", { ...payScreens, PayoutQr: PayoutQrScreen });
const profileTab = tab("ProfileTab", "Perfil", "profile", profileScreens);

/**
 * Each role's tabs in bar order (follow-up 225 §8), and the screens of each
 * tab's stack. E8 (ADR-0111): «Mis pagos» is a tab for the Trainer, the
 * Coordinator and the Nutritionist; the Assistant, whose bar is full, opens
 * it from Perfil.
 */
export const roleTabs: Record<StaffRole, readonly StaffTab[]> = {
  trainer: [
    tab("AgendaTab", "Agenda", "agenda", {
      Agenda: TrainerAgendaScreen,
      Roster: TrainerRosterScreen,
      ReportFault: ReportFaultScreen,
      Notifications: StaffNotificationsScreen,
    }),
    payTab,
    tab("ProfileTab", "Perfil", "profile", { ...profileScreens, ...faultReportScreens }),
  ],
  assistant: [
    // E7 pick A: «Hoy» leads; a Client's file opens inside it on a phone.
    tab("TodayTab", "Hoy", "today", {
      Today: TodayScreen,
      ClassRoster: ClassRosterScreen,
      ...clientScreens,
      ...sellingScreens,
    }),
    tab("ClientsTab", "Clientas", "clients", { ...clientScreens, ...sellingScreens }),
    tab("ScheduleTab", "Horario", "schedule", scheduleScreens),
    tab("CashTab", "Caja", "cash", { CashClose: CashCloseScreen }),
    tab("ProfileTab", "Perfil", "profile", {
      ...profileScreens,
      ...payScreens,
      ...faultReportScreens,
    }),
  ],
  nutritionist: [
    tab("AgendaTab", "Agenda", "agenda", {
      Agenda: NutritionistAgendaScreen,
      Notifications: StaffNotificationsScreen,
    }),
    tab("AvailabilityTab", "Disponibilidad", "availability", {
      Availability: AvailabilityScreen,
      AvailabilityBlockForm: AvailabilityBlockFormScreen,
      RequestDaysOff: RequestDaysOffScreen,
    }),
    payTab,
    profileTab,
  ],
  // E-D01: «Inicio» (the stack keeps its Pagos route names) leads, and what
  // waits for her opens from it; «Cancelar una clase» only from Horario.
  administrator: [
    tab("PaymentsTab", "Inicio", "home", {
      ...administratorPaymentsScreens,
      AttendanceReviews: AttendanceReviewsScreen,
      AttendanceReview: AttendanceReviewScreen,
      DaysOffRequest: DaysOffRequestScreen,
      SaleMistake: SaleMistakeScreen,
    }),
    tab("ClientsTab", "Clientas", "clients", {
      ...clientScreens,
      ...sellingScreens,
      ...grantPauseScreens,
    }),
    tab("ScheduleTab", "Horario", "schedule", {
      ...scheduleScreens,
      EvaluationDetail: EvaluationDetailScreen,
      ...cancelClassScreens,
    }),
    // Walkthrough n.º 11: the Administrator's Comentarios.
    tab("ProfileTab", "Perfil", "profile", {
      ...profileScreens,
      ViewAs: ViewAsScreen,
      Comments: CommentsScreen,
      Comment: CommentScreen,
    }),
  ],
  // E-K06: Inicio · Clientas · Horario · Mis pagos · Perfil; «Para contactar»
  // opens from Inicio, its count on the Inicio tab.
  coordinator: [
    tab(
      "HomeTab",
      "Inicio",
      "home",
      {
        CoordinatorHome: CoordinatorHomeScreen,
        ContactList: ContactListScreen,
        Freezes: FreezesScreen,
        ReviewFreeze: ReviewFreezeScreen,
        ...healthPauseScreens,
        DaysOffRequest: DaysOffRequestScreen,
        ...equipmentFaultScreens,
        Invoices: InvoicesScreen,
        Invoice: InvoiceScreen,
        Notifications: StaffNotificationsScreen,
      },
      { contactsBadge: true },
    ),
    tab("ClientsTab", "Clientas", "clients", {
      ...coordinatorClientScreens,
      ...sellingScreens,
      ...grantPauseScreens,
    }),
    tab("ScheduleTab", "Horario", "schedule", {
      ...scheduleScreens,
      EvaluationDetail: EvaluationDetailScreen,
      ...cancelClassScreens,
      ...equipmentFaultScreens,
    }),
    payTab,
    profileTab,
  ],
};
