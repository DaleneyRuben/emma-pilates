import {
  AuthenticationFlow,
  createTabStackScreenLayout,
  FloatingTabBar,
  EmailChangeLinkScreen,
  homeButtonLabel,
  MobileQueryProvider,
  returnTabsToRoot,
  tabBarHidden,
  WideScreens,
  type MobileNavigationProps,
} from "@pilates/mobile-core";
import { getGetCurrentClientProfileQueryKey } from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStaticNavigation, getFocusedRouteNameFromRoute } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ClassHistoryScreen } from "./booking/class-history-screen";
import { BookingsScreen } from "./booking/bookings-screen";
import { useInviteCodeSources } from "./invite/use-invite-code-sources";
import { BrowseSessionsScreen } from "./booking/browse-sessions-screen";
import { RescheduleScreen } from "./booking/reschedule-screen";
import { SessionDetailScreen } from "./booking/session-detail-screen";
import { ClientApiBaseUrlContext, ClientFetcherContext } from "./client-fetcher";
import { ClientTabIcon, type ClientTabIconName } from "./client-tab-icon";
import { BookEvaluationScreen } from "./evaluations/book-evaluation-screen";
import { EvaluationAvailabilityScreen } from "./evaluations/evaluation-availability-screen";
import { InvoiceDetailScreen } from "./invoices/invoice-detail-screen";
import { MyInvoicesScreen } from "./invoices/my-invoices-screen";
import { HomeScreen } from "./home/home-screen";
import { ClientPushNotifications } from "./notifications/client-push-notifications";
import { useForgetReceiptAtSignOut } from "./payments/kept-receipt";
import { PaymentScreen } from "./payments/payment-screen";
import { InviteesScreen } from "./payments/invitees-screen";
import { ReferralsScreen } from "./payments/referrals-screen";
import { RegularizePaymentScreen } from "./payments/regularize-payment-screen";
import { PaymentStatusScreen } from "./payments/payment-status-screen";
import { PlanDetailScreen } from "./plans/plan-detail-screen";
import { PlansScreen } from "./plans/plans-screen";
import { ClientChangePasswordScreen } from "./profile/change-password-screen";
import { ClientFeedbackScreen } from "./profile/feedback-screen";
import { CloseAccountScreen } from "./profile/close-account-screen";
import { EditProfileScreen } from "./profile/edit-profile-screen";
import { ClientNotificationsScreen } from "./profile/notifications-screen";
import { ProfileScreen } from "./profile/profile-screen";
import { FreezePlanScreen } from "./subscription/freeze-plan-screen";
import { SubscriptionScreen } from "./subscription/subscription-screen";
import { StudioRulesScreen } from "./studio/studio-rules-screen";
import { StudioScreen } from "./studio/studio-screen";
import { WelcomeGate } from "./studio/welcome-gate";

const unavailableFetcher: typeof globalThis.fetch = async () => {
  throw new Error("The authenticated API fetcher is unavailable");
};

// Design follow-up 254 § 3 (owner, 2026-11-06): the bar stays on browsing
// screens (class detail, Mi plan, Mis facturas, Notificaciones, Evaluación
// nutricional, which holds the booked Evaluations since finding 70) and hides
// only inside these tasks.
const taskRoutes: ReadonlySet<string> = new Set([
  // Buying a plan: choose, start date and invoice, pay, upload the receipt
  "Plans",
  "PlanDetail",
  "Payment",
  "PaymentStatus",
  // Follow-up 331: a new receipt for an observed payment
  "RegularizePayment",
  // Freezing the plan
  "FreezePlan",
  // Booking an evaluation
  "BookEvaluation",
  "Reschedule",
  "EditProfile",
  "ChangePassword",
  "Feedback",
  "CloseAccount",
]);

// FIX-023: a screen over the tab bar drops the bottom safe area; a task,
// which hides the bar, keeps it.
const screenLayout = createTabStackScreenLayout(
  taskRoutes,
  new Set(["Home", "Browse", "MyBookings", "Profile"]),
);

// Plan and Subscription screens are reachable from Home, Reservar, and Perfil.
const planScreens = {
  Plans: PlansScreen,
  PlanDetail: PlanDetailScreen,
  Payment: PaymentScreen,
  PaymentStatus: PaymentStatusScreen,
  // Follow-up 331: Inicio, Mi plan, the class detail and C1 open it.
  RegularizePayment: RegularizePaymentScreen,
  Subscription: SubscriptionScreen,
  // Finding 51: Pausar plan, a task over Mi plan (follow-up 259 A).
  FreezePlan: FreezePlanScreen,
};

// Evaluation and Referral screens open from Home's quick actions and Perfil.
const shortcutScreens = {
  EvaluationAvailability: EvaluationAvailabilityScreen,
  BookEvaluation: BookEvaluationScreen,
  Referrals: ReferralsScreen,
  Invitees: InviteesScreen,
  // FIX-044: «Mis facturas» opens from Perfil and from its notification.
  MyInvoices: MyInvoicesScreen,
  InvoiceDetail: InvoiceDetailScreen,
};

const HomeStack = createNativeStackNavigator({
  screenLayout,
  screenOptions: { headerShown: false },
  // Walkthrough n.º 11: the Inicio bell opens Notificaciones over Inicio.
  screens: {
    Home: HomeScreen,
    Notifications: ClientNotificationsScreen,
    ...planScreens,
    ...shortcutScreens,
  },
});

const BookingsStack = createNativeStackNavigator({
  screenLayout,
  screenOptions: { headerShown: false },
  screens: {
    MyBookings: BookingsScreen,
    // Redesign C05 (decision 6): a following booking opens its class detail.
    SessionDetail: SessionDetailScreen,
    Reschedule: RescheduleScreen,
    // Redesign 07T: «Ver todo el historial» from 05T's Historial column.
    ClassHistory: ClassHistoryScreen,
  },
});

const BookingStack = createNativeStackNavigator({
  screenLayout,
  screenOptions: { headerShown: false },
  screens: {
    Browse: BrowseSessionsScreen,
    SessionDetail: SessionDetailScreen,
    // Idea 14: a class opened from Reservar moves from its late-cancel sheet.
    Reschedule: RescheduleScreen,
    ...planScreens,
  },
});

const ProfileStack = createNativeStackNavigator({
  screenLayout,
  screenOptions: { headerShown: false },
  screens: {
    Profile: ProfileScreen,
    EditProfile: EditProfileScreen,
    Notifications: ClientNotificationsScreen,
    ChangePassword: ClientChangePasswordScreen,
    Feedback: ClientFeedbackScreen,
    CloseAccount: CloseAccountScreen,
    // Follow-up 332: «El estudio» and «Cómo funciona el estudio» (M1–M4).
    Studio: StudioScreen,
    StudioRules: StudioRulesScreen,
    ...shortcutScreens,
    ...planScreens,
  },
});

const tabOptions =
  (title: string, icon: ClientTabIconName, root: string) =>
  ({ route }: { route: Parameters<typeof getFocusedRouteNameFromRoute>[0] }) => {
    const hidden = tabBarHidden(taskRoutes, getFocusedRouteNameFromRoute(route), root);
    return {
      // The floating bar gives each tab the tab role; its name is its label.
      tabBarAccessibilityLabel: title,
      tabBarButtonTestID: `tab-${icon}`,
      tabBarIcon: ({ color }: { color: string }) => <ClientTabIcon color={color} name={icon} />,
      tabBarStyle: hidden ? { display: "none" as const } : undefined,
      title,
    };
  };

// Each tab's root screen, the first of its stack.
const tabRoots = {
  HomeTab: "Home",
  Booking: "Browse",
  Bookings: "MyBookings",
  ProfileTab: "Profile",
} as const;

const ClientTabs = createBottomTabNavigator({
  // Walkthrough n.º 28 and 55: tapping a tab opens it on its root screen,
  // even when a notification opened it on another screen.
  screenListeners: returnTabsToRoot(tabRoots),
  // Redesign (rule 5): the floating capsule, 460 pt and centred on a tablet.
  tabBar: (props) => <FloatingTabBar {...props} />,
  // A phone keeps its labels under the icons.
  screenOptions: { headerShown: false },
  screens: {
    HomeTab: { screen: HomeStack, options: tabOptions("Inicio", "home", tabRoots.HomeTab) },
    Booking: {
      screen: BookingStack,
      options: tabOptions("Reservar", "booking", tabRoots.Booking),
    },
    Bookings: {
      screen: BookingsStack,
      options: tabOptions("Mis reservas", "bookings", tabRoots.Bookings),
    },
    // The owner removed the Perfil tab's unread pill (2026-11-02): it is on the Inicio bell.
    ProfileTab: {
      screen: ProfileStack,
      options: tabOptions("Perfil", "profile", tabRoots.ProfileTab),
    },
  },
});

const AuthenticatedClientNavigation = createStaticNavigation(ClientTabs);

// IDN-008: the link sent to the new address is confirmed here whether or not
// someone is signed in; a signed-in Client then sees the new email on Perfil.
function SignedInEmailChangeLink({
  api,
  onDone,
  opened,
  token,
}: {
  api: MobileNavigationProps["authenticationApi"];
  onDone: () => void;
  opened?: object;
  token: string;
}) {
  const queryClient = useQueryClient();
  return (
    <EmailChangeLinkScreen
      api={api}
      doneLabel={homeButtonLabel("client")}
      onDone={(changed) => {
        if (changed) {
          void queryClient.invalidateQueries({
            queryKey: getGetCurrentClientProfileQueryKey(),
          });
        }
        onDone();
      }}
      opened={opened}
      token={token}
    />
  );
}

// Follow-up 289: every Client screen, signed in or not, takes the tablet page.
export function ClientNavigation(props: MobileNavigationProps) {
  return (
    <WideScreens>
      <ClientScreens {...props} />
    </WideScreens>
  );
}

function ClientScreens({
  accountId,
  apiBaseUrl,
  apiFetcher,
  authenticationApi,
  authenticationIntent,
  installationIdentifier,
  biometricLock,
  onAuthenticationIntentHandled,
  onLogin,
  onRecoveryCredential,
  emailRequestLog,
  pendingRegistrationStore,
  pushPlatform,
  role,
  signOutNotice,
}: MobileNavigationProps) {
  // The intent, not its token: the same link opened again is tried again (1-57).
  const [handledLink, setHandledLink] = useState<typeof authenticationIntent>(null);
  const invite = useInviteCodeSources();
  useForgetReceiptAtSignOut({ locked: biometricLock !== undefined, signedIn: role === "client" });
  const emailChangeToken =
    authenticationIntent?.type === "confirm-email-change" && authenticationIntent !== handledLink
      ? authenticationIntent.token
      : null;
  // Told to the app too: Face ID's screen replaces this navigation after a sign-in, and its state
  // with it (follow-up 377).
  const forgetLink = () => {
    setHandledLink(authenticationIntent);
    if (authenticationIntent !== null) onAuthenticationIntentHandled?.(authenticationIntent);
  };

  if (role === "client") {
    return (
      <MobileQueryProvider accountId={accountId}>
        <ClientFetcherContext.Provider value={apiFetcher ?? unavailableFetcher}>
          <ClientApiBaseUrlContext.Provider value={apiBaseUrl}>
            <ClientPushNotifications
              fetcher={apiFetcher ?? unavailableFetcher}
              installationIdentifier={installationIdentifier}
              platform={pushPlatform}
            >
              {({ onReady, ref }) =>
                emailChangeToken === null ? (
                  <WelcomeGate
                    onRules={() =>
                      ref.navigate("ProfileTab", { screen: "StudioRules", initial: false })
                    }
                  >
                    <AuthenticatedClientNavigation onReady={onReady} ref={ref} />
                  </WelcomeGate>
                ) : (
                  <SignedInEmailChangeLink
                    api={authenticationApi}
                    onDone={forgetLink}
                    opened={authenticationIntent ?? undefined}
                    token={emailChangeToken}
                  />
                )
              }
            </ClientPushNotifications>
          </ClientApiBaseUrlContext.Provider>
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>
    );
  }

  if (emailChangeToken !== null) {
    return (
      <EmailChangeLinkScreen
        api={authenticationApi}
        onDone={forgetLink}
        opened={authenticationIntent ?? undefined}
        token={emailChangeToken}
      />
    );
  }

  return (
    <AuthenticationFlow
      api={authenticationApi}
      intent={authenticationIntent}
      notice={signOutNotice}
      biometricLock={biometricLock}
      onIntentHandled={onAuthenticationIntentHandled}
      onLogin={onLogin}
      onRecoveryCredential={onRecoveryCredential}
      emailRequestLog={emailRequestLog}
      pendingRegistrationStore={pendingRegistrationStore}
      readClipboardCode={invite.readClipboardCode}
      suggestedReferralCode={invite.suggestedReferralCode}
    />
  );
}
