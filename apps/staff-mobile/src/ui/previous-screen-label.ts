import { NavigationContext, NavigationRouteContext } from "@react-navigation/native";
import { useCallback, useContext, useSyncExternalStore } from "react";

/**
 * What a back control calls the screen it returns to (redesign, rule 1:
 * «volver con nombre»), by that screen's route. A route whose title depends
 * on its data (a Client's file, her bookings) is left out: its screen passes
 * the name itself.
 */
export const screenTitles: Readonly<Record<string, string>> = {
  Agenda: "Agenda",
  AttendanceReviews: "Asistencia por revisar",
  Availability: "Mi disponibilidad",
  BrowseSessions: "Reservar una clase",
  CancelClass: "Cancelar una clase",
  CashClose: "Caja",
  ClientSearch: "Clientas",
  Comments: "Comentarios",
  ContactList: "Para contactar",
  // E-K06: the Coordinator's first tab.
  CoordinatorHome: "Inicio",
  EquipmentFaults: "Fallas de equipos",
  Freezes: "Congelamientos",
  Invoices: "Facturas",
  MyPay: "Mis pagos",
  Notifications: "Notificaciones",
  // E-D01: the Administrator's first tab opens on her «Inicio».
  Payments: "Inicio",
  PayStatement: "Liquidación",
  // E-D04: Confirmar pago goes back to «Pagos pendientes».
  PendingPayments: "Pagos pendientes",
  Profile: "Perfil",
  Salaries: "Sueldos",
  Schedule: "Horario",
  SelectPlan: "Elige un plan",
  Today: "Hoy",
};

export function previousScreenLabel(
  state: { index: number; routes: readonly { name: string }[] } | undefined,
): string | undefined {
  if (state === undefined) return undefined;
  const previous = state.routes[state.index - 1]?.name;
  return previous === undefined ? undefined : screenTitles[previous];
}

/** The label of the stack's first screen, where a popToTop lands. */
export function rootScreenLabel(
  state: { routes: readonly { name: string }[] } | undefined,
): string | undefined {
  const root = state?.routes[0]?.name;
  return root === undefined ? undefined : screenTitles[root];
}

/** The label of this stack's root, or nothing outside a navigator. */
export function useRootScreenLabel(): string | undefined {
  const navigation = useContext(NavigationContext);
  return navigation === undefined ? undefined : rootScreenLabel(navigation.getState());
}

/** The label of the screen under the route `key` in `state`. */
export function screenLabelUnder(
  state: { routes: readonly { key: string; name: string }[] } | undefined,
  key: string | undefined,
): string | undefined {
  if (state === undefined || key === undefined) return undefined;
  const position = state.routes.findIndex((route) => route.key === key);
  const previous = position > 0 ? state.routes[position - 1]?.name : undefined;
  return previous === undefined ? undefined : screenTitles[previous];
}

const noSubscription = () => () => undefined;

/**
 * The label of the screen under this one in its stack. It reads the
 * navigator through context, so a header drawn outside one (a tablet panel,
 * a test) simply gets none. Tester A4: it looks this screen's own route up
 * (not the stack's top) and follows the navigator's state, so the label is
 * right on the first render and stays right while screens come and go.
 */
export function usePreviousScreenLabel(): string | undefined {
  const navigation = useContext(NavigationContext);
  const route = useContext(NavigationRouteContext);
  const subscribe = useCallback(
    (onChange: () => void) =>
      navigation === undefined ? noSubscription() : navigation.addListener("state", onChange),
    [navigation],
  );
  const read = () =>
    navigation === undefined ? undefined : screenLabelUnder(navigation.getState(), route?.key);
  return useSyncExternalStore(subscribe, read, read);
}
