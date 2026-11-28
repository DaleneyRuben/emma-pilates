import {
  createTabStackScreenLayout,
  popTabToRootOnPress,
  TabBarButton,
  tabBarHidden,
  TabLabel,
  tabBarStyleFor,
  tabBarItemStyle,
  tabBarTints,
} from "@pilates/mobile-core";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  createStaticNavigation,
  getFocusedRouteNameFromRoute,
  type ParamListBase,
  type RouteProp,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { PixelRatio } from "react-native";
import { initialWindowMetrics } from "react-native-safe-area-context";

import { CancelClassScreen } from "../administrator/cancel-class-screen";
import { CancelSessionScreen } from "../administrator/cancel-session-screen";
import { FreezesScreen } from "../administrator/freezes-screen";
import { PendingPaymentsScreen } from "../administrator/pending-payments-screen";
import { InvoiceScreen } from "../invoices/invoice-screen";
import { InvoicesScreen } from "../invoices/invoices-screen";
import { ReviewFreezeScreen } from "../administrator/review-freeze-screen";
import { ReviewPaymentScreen } from "../administrator/review-payment-screen";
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
import { ContactListScreen } from "../coordinator/contact-list-screen";
import { ViewAsScreen } from "../impersonation/view-as-screen";
import type { StaffRole } from "../notifications/notification-destinations";
import { AvailabilityBlockFormScreen } from "../nutritionist/availability-block-form-screen";
import { AvailabilityScreen } from "../nutritionist/availability-screen";
import { NutritionistAgendaScreen } from "../nutritionist/nutritionist-agenda-screen";
import { StaffChangePasswordScreen } from "../profile/staff-change-password-screen";
import { CommentScreen } from "../comments/comment-screen";
import { CommentsScreen } from "../comments/comments-screen";
import { StaffFeedbackScreen } from "../profile/staff-feedback-screen";
import { StaffNotificationsScreen } from "../profile/staff-notifications-screen";
import { PayoutQrScreen } from "../profile/payout-qr/payout-qr-screen";
import { StaffReferralCodeScreen } from "../profile/staff-referral-code-screen";
import { PayGroupScreen } from "../profile/pay-group-screen";
import { PayStatementScreen } from "../profile/pay-statement-screen";
import { StaffPayScreen } from "../profile/staff-pay-screen";
import { StaffProfileScreen } from "../profile/staff-profile-screen";
import { ScheduleScreen } from "../schedule/schedule-screen";
import { ReportFaultScreen } from "../trainer/report-fault-screen";
import { TrainerAgendaScreen } from "../trainer/trainer-agenda-screen";
import { TrainerRosterScreen } from "../trainer/trainer-roster-screen";
import { ContactsTabIcon } from "./contacts-tab-icon";
import { StaffTabIcon, type StaffTabIconName } from "./staff-tab-icon";
import { EquipmentFaultScreen } from "../equipment-faults/equipment-fault-screen";
import { EquipmentFaultsScreen } from "../equipment-faults/equipment-faults-screen";

// Design follow-up 254 § 3 (owner, 2026-11-06): the bar stays while browsing
// and hides only inside these tasks, which end on a button at the bottom.
const taskRoutes: ReadonlySet<string> = new Set([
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
  "Invoice",
  "ChangePassword",
  "Feedback",
  "Comment",
  "ReferralCode",
  "PayoutQr",
  "ReportFault",
  "AvailabilityBlockForm",
  "ViewAs",
]);

// Every tab's root. The Assistant's Caja is Cerrar caja itself, a root that
// keeps its bar although the Administrator opens it as a task from Pagos.
const tabRoots: ReadonlySet<string> = new Set([
  "Today",
  "Agenda",
  "MyPay",
  "Profile",
  "ClientSearch",
  "Schedule",
  "CashClose",
  "Availability",
  "Payments",
  "ContactList",
]);

// FIX-023: a screen over the tab bar drops the bottom safe area; a task,
// which hides the bar, keeps it.
const stackConfig = {
  screenLayout: createTabStackScreenLayout(taskRoutes, tabRoots),
  screenOptions: { headerShown: false },
} as const;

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

// A Client's file and everything reached from it (S05–S10, S21, S22). The
// Coordinator registers Clients (FIX-040) but never sells (ADR-0102), so she
// drops `sellingScreens`.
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
  // the Coordinator, and from Pagos for the Administrator.
  Invoices: InvoicesScreen,
  Invoice: InvoiceScreen,
};
const sellingScreens = {
  SelectPlan: SelectPlanScreen,
  ConfirmCashPayment: ConfirmCashPaymentScreen,
};
// Finding 111 and E2 B: a statement opens from «Historial» over the tab bar,
// and each of its concepts opens by day.
const payScreens = {
  MyPay: StaffPayScreen,
  PayStatement: PayStatementScreen,
  PayGroup: PayGroupScreen,
};
const cancelClassScreens = { CancelClass: CancelClassScreen, CancelSession: CancelSessionScreen };
// Owner, 2026-11-28 (placement A): the Administrator's Pagos and the
// Coordinator's Horario open the equipment faults.
const equipmentFaultScreens = {
  EquipmentFaults: EquipmentFaultsScreen,
  EquipmentFault: EquipmentFaultScreen,
};

// The bar's height is its padded pill plus the device's bottom inset (the home
// indicator), at the device's text size. Both apps are portrait only, so the
// launch metrics hold, as they do for React Navigation's own bar height.
const tabBarStyle = tabBarStyleFor(
  initialWindowMetrics?.insets ?? { bottom: 0 },
  PixelRatio.getFontScale(),
);

const tabOptions =
  (title: string, icon: StaffTabIconName, root: string) =>
  ({ route }: { route: RouteProp<ParamListBase> }) => ({
    tabBarButtonTestID: `tab-${icon}`,
    tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) =>
      icon === "contacts" ? (
        <ContactsTabIcon color={color} focused={focused} />
      ) : (
        <StaffTabIcon color={color} focused={focused} name={icon} />
      ),
    // A drawn label gives the tab no name of its own.
    tabBarAccessibilityLabel: title,
    // Core's label: `pastilla`, white on the open tab's pill, never shrunk.
    tabBarLabel: ({ focused }: { focused: boolean }) => (
      <TabLabel focused={focused}>{title}</TabLabel>
    ),
    tabBarStyle: tabBarHidden(taskRoutes, getFocusedRouteNameFromRoute(route), root)
      ? { display: "none" as const }
      : tabBarStyle,
    title,
  });

const profileTab = {
  screen: createNativeStackNavigator({ ...stackConfig, screens: profileScreens }),
  options: tabOptions("Perfil", "profile", "Profile"),
};

// E8 (ADR-0111): «Mis pagos» is a tab for the Trainer, the Coordinator and the
// Nutritionist, with «Mi QR de cobro» one tap away; the Assistant, whose bar
// is full, opens it from Perfil.
const payTab = {
  screen: createNativeStackNavigator({
    ...stackConfig,
    screens: { ...payScreens, PayoutQr: PayoutQrScreen },
  }),
  options: tabOptions("Mis pagos", "pay", "MyPay"),
};
const assistantProfileTab = {
  screen: createNativeStackNavigator({
    ...stackConfig,
    screens: { ...profileScreens, ...payScreens },
  }),
  options: tabOptions("Perfil", "profile", "Profile"),
};

// Follow-up 225 §8: one tab bar per role, drawn like the client's, on Lino.
const tabConfig = {
  // Walkthrough n.º 28: tapping a tab opens it on its root screen.
  screenListeners: popTabToRootOnPress,
  screenOptions: {
    headerShown: false,
    // Rosa Emma: the open tab is a 600 pill with white icon and label.
    ...tabBarTints,
    tabBarButton: TabBarButton,
    tabBarItemStyle,
    tabBarLabelPosition: "below-icon",
  },
} as const;

export const roleNavigation: Record<StaffRole, ReturnType<typeof createStaticNavigation>> = {
  trainer: createStaticNavigation(
    createBottomTabNavigator({
      ...tabConfig,
      screens: {
        AgendaTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: {
              Agenda: TrainerAgendaScreen,
              Roster: TrainerRosterScreen,
              ReportFault: ReportFaultScreen,
              Notifications: StaffNotificationsScreen,
            },
          }),
          options: tabOptions("Agenda", "agenda", "Agenda"),
        },
        PayTab: payTab,
        ProfileTab: profileTab,
      },
    }),
  ),
  assistant: createStaticNavigation(
    createBottomTabNavigator({
      ...tabConfig,
      screens: {
        // E7 pick A: «Hoy» leads; a Client's file opens inside it on a phone.
        TodayTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { Today: TodayScreen, ...clientScreens, ...sellingScreens },
          }),
          options: tabOptions("Hoy", "today", "Today"),
        },
        ClientsTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { ...clientScreens, ...sellingScreens },
          }),
          options: tabOptions("Clientas", "clients", "ClientSearch"),
        },
        ScheduleTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { Schedule: ScheduleScreen },
          }),
          options: tabOptions("Horario", "schedule", "Schedule"),
        },
        CashTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { CashClose: CashCloseScreen },
          }),
          options: tabOptions("Caja", "cash", "CashClose"),
        },
        ProfileTab: assistantProfileTab,
      },
    }),
  ),
  nutritionist: createStaticNavigation(
    createBottomTabNavigator({
      ...tabConfig,
      screens: {
        AgendaTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { Agenda: NutritionistAgendaScreen, Notifications: StaffNotificationsScreen },
          }),
          options: tabOptions("Agenda", "agenda", "Agenda"),
        },
        AvailabilityTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: {
              Availability: AvailabilityScreen,
              AvailabilityBlockForm: AvailabilityBlockFormScreen,
            },
          }),
          options: tabOptions("Disponibilidad", "availability", "Availability"),
        },
        PayTab: payTab,
        ProfileTab: profileTab,
      },
    }),
  ),
  // Cancelar una clase, Congelamientos and Cerrar caja open from Pagos (owner, 2026-11-02).
  administrator: createStaticNavigation(
    createBottomTabNavigator({
      ...tabConfig,
      screens: {
        PaymentsTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: {
              Payments: PendingPaymentsScreen,
              ReviewPayment: ReviewPaymentScreen,
              Freezes: FreezesScreen,
              ReviewFreeze: ReviewFreezeScreen,
              ...cancelClassScreens,
              ...equipmentFaultScreens,
              CashClose: CashCloseScreen,
              Notifications: StaffNotificationsScreen,
              Invoices: InvoicesScreen,
              Invoice: InvoiceScreen,
            },
          }),
          options: tabOptions("Pagos", "payments", "Payments"),
        },
        ClientsTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { ...clientScreens, ...sellingScreens },
          }),
          options: tabOptions("Clientas", "clients", "ClientSearch"),
        },
        ScheduleTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { Schedule: ScheduleScreen, ...cancelClassScreens },
          }),
          options: tabOptions("Horario", "schedule", "Schedule"),
        },
        ProfileTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            // Walkthrough n.º 11: the Administrator's Comentarios.
            screens: {
              ...profileScreens,
              ViewAs: ViewAsScreen,
              Comments: CommentsScreen,
              Comment: CommentScreen,
            },
          }),
          options: tabOptions("Perfil", "profile", "Profile"),
        },
      },
    }),
  ),
  coordinator: createStaticNavigation(
    createBottomTabNavigator({
      ...tabConfig,
      screens: {
        ClientsTab: {
          screen: createNativeStackNavigator({ ...stackConfig, screens: clientScreens }),
          options: tabOptions("Clientas", "clients", "ClientSearch"),
        },
        ContactsTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { ContactList: ContactListScreen },
          }),
          options: tabOptions("Para contactar", "contacts", "ContactList"),
        },
        ScheduleTab: {
          screen: createNativeStackNavigator({
            ...stackConfig,
            screens: { Schedule: ScheduleScreen, ...cancelClassScreens, ...equipmentFaultScreens },
          }),
          options: tabOptions("Horario", "schedule", "Schedule"),
        },
        PayTab: payTab,
        ProfileTab: profileTab,
      },
    }),
  ),
};
