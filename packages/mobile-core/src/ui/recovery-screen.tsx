import { createContext, type ReactNode, useContext } from "react";

import { Screen } from "./screen";
import { StateScreen } from "./state-screen";

/** Follow-up 89: the plain empty state with an action, drawn where a screen failed. */
export const recoveryCopy = {
  action: "Reintentar",
  /** One sentence per app (E-A13a staff, C02z client), in Destructivo (§7b). */
  notes: {
    client: "No pudimos mostrar esta pantalla. Si vuelve a pasar, cierra y abre la app.",
    staff: "No pudimos mostrar esta pantalla.",
  },
  title: "Algo salió mal",
} as const;

type RecoveryApp = keyof typeof recoveryCopy.notes;

const RecoveryApp = createContext<RecoveryApp>("staff");

/** Picks the app's own «Algo salió mal» sentence for every recovery screen under it. */
export function RecoveryCopyProvider({ app, children }: { app: RecoveryApp; children: ReactNode }) {
  return <RecoveryApp.Provider value={app}>{children}</RecoveryApp.Provider>;
}

/**
 * C02z / E-A13a: the block in the middle of the screen, the alert on a white
 * disc, the title, the app's sentence in Destructivo, and the solid
 * «Reintentar» across the block.
 */
export function RecoveryScreen({ onRetry }: { onRetry: () => void }) {
  const app = useContext(RecoveryApp);
  return (
    <Screen>
      <StateScreen
        icon="alert"
        iconSize={30}
        iconTone="destructivo"
        layout="middle"
        note={recoveryCopy.notes[app]}
        noteTone="destructivo"
        primaryAction={{ label: recoveryCopy.action, onPress: onRetry }}
        testID="recovery-screen"
        testIDPrefix="recovery-screen"
        title={recoveryCopy.title}
        titleTone="destructivo"
      />
    </Screen>
  );
}
