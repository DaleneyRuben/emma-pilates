import { backLabelFor } from "./back-label";

describe("backLabelFor", () => {
  it("names the screen she came from", () => {
    expect(backLabelFor("Home")).toBe("Inicio");
    expect(backLabelFor("Profile")).toBe("Perfil");
    expect(backLabelFor("Subscription")).toBe("Mi plan");
    expect(backLabelFor("Plans")).toBe("Elige tu plan");
    expect(backLabelFor("PlanDetail")).toBe("Detalle del plan");
    expect(backLabelFor("Notifications")).toBe("Notificaciones");
  });

  // A class detail or a payment's result has no fixed name: a plain «Volver».
  it("leaves the label out for a screen without a name or no screen", () => {
    expect(backLabelFor("PaymentStatus")).toBeUndefined();
    expect(backLabelFor("SessionDetail")).toBeUndefined();
    expect(backLabelFor(undefined)).toBeUndefined();
  });
});
