import { useNavigationState } from "@react-navigation/native";

/**
 * The route under this one in its stack, so a back control can name the
 * screen it returns to (redesign, rule 1) when a screen opens from several.
 */
export function usePreviousRouteName(): string | undefined {
  return useNavigationState((state) => state?.routes[state.index - 1]?.name);
}

/** «Volver a Lucía Fernández» only when the screen under is her file. */
export function backToClientFile(previous: string | undefined, clientName: string) {
  return previous === "ClientOverview" && clientName.trim() !== "" ? clientName : undefined;
}
