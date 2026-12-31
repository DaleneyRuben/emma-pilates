import { noPlanSaleLine } from "./plan-sale-line";

/** What «Registrar pago» says when a sale or its QR is refused. */
export const inReviewLine = "La clienta tiene un pago en revisión.";
export const recordedLine = "Este pago ya quedó registrado.";

export const qrNotShownLine = "No pudimos mostrar el QR. Inténtalo de nuevo.";

export const openPurchaseLine = "La clienta tiene una compra en curso desde la app.";

export const paymentProblems: Record<string, string> = {
  subscription_not_expired: "La clienta ya tiene un plan activo.",
  purchase_intent_open_exists: openPurchaseLine,
  branch_not_assigned: "Solo puedes registrar pagos en tus sucursales.",
  opening_date_not_set: noPlanSaleLine,
  plan_not_purchasable: "Este plan ya no está disponible.",
  start_date_out_of_window: "Esa fecha de inicio no está disponible.",
  future_subscription_exists: "La clienta ya tiene un próximo plan.",
  start_date_before_booked_class:
    "La clienta tiene una clase reservada con su acceso actual. Elige un inicio después de esa clase.",
};
