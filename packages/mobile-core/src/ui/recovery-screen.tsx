import { Screen } from "./screen";
import { StateScreen } from "./state-screen";

/** Follow-up 89: the plain empty state with an action, drawn where a screen failed. */
export const recoveryCopy = {
  action: "Reintentar",
  note: "No pudimos mostrar esta pantalla. Inténtalo de nuevo; si vuelve a pasar, cierra la app y ábrela otra vez.",
  title: "Algo salió mal",
} as const;

/**
 * C02z / E-A13a: the block in the middle of the screen, the alert on a white
 * disc, the title, the sentence, and the solid «Reintentar» across the block.
 */
export function RecoveryScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <Screen>
      <StateScreen
        icon="alert"
        iconSize={30}
        layout="middle"
        note={recoveryCopy.note}
        primaryAction={{ label: recoveryCopy.action, onPress: onRetry }}
        testID="recovery-screen"
        testIDPrefix="recovery-screen"
        title={recoveryCopy.title}
      />
    </Screen>
  );
}
