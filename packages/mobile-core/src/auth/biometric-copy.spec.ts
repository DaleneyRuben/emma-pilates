import { biometricCopy } from "./biometric-copy";

describe("biometricCopy", () => {
  it("speaks of Face ID on iOS", () => {
    expect(biometricCopy("ios")).toEqual({
      blocked: {
        action: "Abrir Ajustes",
        message: "Permite que la app lo use en Ajustes.",
        title: "Face ID está desactivado",
      },
      unavailable: {
        message: "Revisa Face ID en los ajustes del iPhone e intenta de nuevo.",
        title: "Face ID no está disponible",
      },
      enabledToast: "Listo: la próxima vez entras con Face ID.",
      glyph: "faceId",
      offerAction: "Usar Face ID",
      offerTitle: ["Entra con", "Face ID"],
      offerNote: ["Sirve cualquier cara guardada", "en el Face ID de este iPhone."],
      otherAccountNote: null,
      switchLabel: "Entrar con Face ID",
      unlockLabel: "Entrar con Face ID",
    });
  });

  it("speaks of the fingerprint everywhere else", () => {
    expect(biometricCopy("android")).toEqual({
      blocked: {
        action: "Abrir ajustes",
        message: "Guarda una en los ajustes de seguridad del celular.",
        title: "Tu huella no está disponible",
      },
      unavailable: null,
      enabledToast: "Listo: la próxima vez entras con tu huella.",
      glyph: "fingerprint",
      offerAction: "Usar mi huella",
      offerTitle: ["Entra con", "tu huella"],
      offerNote: ["Sirve cualquier huella", "guardada en este celular."],
      otherAccountNote: "«Usar otra cuenta» quita la huella de este celular.",
      switchLabel: "Entrar con huella",
      unlockLabel: "Entrar con tu huella",
    });
  });

  // E28 (redesign-coverage «parece un error del código»): an iPad is not an iPhone.
  it("names the iPad on an iPad", () => {
    const copy = biometricCopy("ios", true);

    expect(copy.offerNote).toEqual([
      "Sirve cualquier cara guardada",
      "en el Face ID de este iPad.",
    ]);
    expect(copy.unavailable?.message).toBe(
      "Revisa Face ID en los ajustes del iPad e intenta de nuevo.",
    );
  });
});
