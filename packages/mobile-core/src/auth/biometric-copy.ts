import { Platform } from "react-native";

export type BiometricCopy = {
  /**
   * The system refuses them to the app (iOS: its Face ID permission; Android:
   * no fingerprint saved): the alert that leads to Settings.
   */
  blocked: { action: string; message: string; title: string };
  /** iOS: Face ID locked out or no longer set up; the app's Settings cannot help. */
  unavailable: { message: string; title: string } | null;
  enabledToast: string;
  glyph: "faceId" | "fingerprint";
  offerAction: string;
  /** Where it is offered only (owner Q3): any saved face or print works. Two lines. */
  offerNote: readonly [string, string];
  /** Two lines (follow-up 377). */
  offerTitle: readonly [string, string];
  /** Under «Hola de nuevo» on Android (canvas B); iOS-3 shows none. */
  otherAccountNote: string | null;
  switchLabel: string;
  unlockLabel: string;
};

/** Face ID on iOS, the fingerprint («huella») everywhere else; an iPad is named as one (E28). */
export function biometricCopy(
  os: string = Platform.OS,
  isPad: boolean = Platform.OS === "ios" && Platform.isPad,
): BiometricCopy {
  if (os === "ios") {
    const device = isPad ? "iPad" : "iPhone";
    return {
      blocked: {
        action: "Abrir Ajustes",
        message: "Permite que la app lo use en Ajustes.",
        title: "Face ID está desactivado",
      },
      unavailable: {
        message: `Revisa Face ID en los ajustes del ${device} e intenta de nuevo.`,
        title: "Face ID no está disponible",
      },
      enabledToast: "Listo: la próxima vez entras con Face ID.",
      glyph: "faceId",
      offerAction: "Usar Face ID",
      offerNote: ["Sirve cualquier cara guardada", `en el Face ID de este ${device}.`],
      offerTitle: ["Entra con", "Face ID"],
      otherAccountNote: null,
      switchLabel: "Entrar con Face ID",
      unlockLabel: "Entrar con Face ID",
    };
  }

  return {
    blocked: {
      action: "Abrir ajustes",
      message: "Guarda una en los ajustes de seguridad del celular.",
      title: "Tu huella no está disponible",
    },
    unavailable: null,
    enabledToast: "Listo: la próxima vez entras con tu huella.",
    glyph: "fingerprint",
    offerAction: "Usar mi huella",
    offerNote: ["Sirve cualquier huella", "guardada en este celular."],
    offerTitle: ["Entra con", "tu huella"],
    otherAccountNote: "«Usar otra cuenta» quita la huella de este celular.",
    switchLabel: "Entrar con huella",
    unlockLabel: "Entrar con tu huella",
  };
}
