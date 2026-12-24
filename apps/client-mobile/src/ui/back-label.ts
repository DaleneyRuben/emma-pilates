import { useNavigationState } from "@react-navigation/native";

/** The name each screen goes by on the back control of the screen above it. */
const screenNames: Record<string, string> = {
  Browse: "Reservar",
  EvaluationAvailability: "Evaluación nutricional",
  Home: "Inicio",
  MyBookings: "Mis reservas",
  MyInvoices: "Mis facturas",
  Notifications: "Notificaciones",
  PlanDetail: "Detalle del plan",
  Plans: "Elige tu plan",
  Profile: "Perfil",
  Referrals: "Invita a una amiga",
  Subscription: "Mi plan",
};

/** The back control's label for a route name, or none for a screen without one. */
export function backLabelFor(previous: string | undefined): string | undefined {
  return previous === undefined ? undefined : screenNames[previous];
}

/**
 * Redesign, rule 1: the back control names the screen she came from, so a
 * screen reached from Inicio, Reservar or Perfil says which.
 */
export function useBackLabel(): string | undefined {
  return useNavigationState((state) => backLabelFor(state?.routes[state.index - 1]?.name));
}
