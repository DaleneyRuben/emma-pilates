import {
  formatListDate,
  type AdminClientDetailDto,
} from "@pilates/api-contracts";

const reservas = (count: number) =>
  count === 1 ? "su reserva futura" : `sus ${count} reservas futuras`;
const evaluaciones = (count: number) =>
  count === 1
    ? "su evaluación nutricional"
    : `sus ${count} evaluaciones nutricionales`;

/**
 * Follow-ups 66 and 101: what closing does to this Client. `ends` is the
 * dialog's own text (her Plan, then what always happens) and `cancelled`
 * what was still ahead of her, said apart when there is any.
 */
export const describeClosureForAdministrator = (
  client: AdminClientDetailDto,
): { ends: string[]; cancelled: string[] } => {
  const { closure, subscription } = client;
  const cancelled = [
    ...(closure.futureBookingCount > 0
      ? [reservas(closure.futureBookingCount)]
      : []),
    ...(closure.upcomingEvaluationCount > 0
      ? [evaluaciones(closure.upcomingEvaluationCount)]
      : []),
  ];
  const plan = subscription.subscription;
  // The gifts and courtesies on top of the Plan are lost too (W22).
  const left = (plan?.remainingClassAllowance ?? 0) + (plan?.extraClasses ?? 0);
  return {
    ends: [
      ...(plan == null ||
      subscription.status === "none" ||
      subscription.status === "expired"
        ? []
        : [
            `Su plan ${plan.planName} termina hoy, sin reembolso${
              left === 0
                ? ""
                : left === 1
                  ? "; pierde la clase que le queda"
                  : `; pierde las ${left} clases que le quedan`
            }.`,
          ]),
      "Se cierra su sesión en todos sus dispositivos y su correo queda libre.",
      "Se borran su nombre, correo, teléfono y foto. Sus pagos y clases se conservan sin sus datos, para la contabilidad del estudio.",
    ],
    cancelled: [
      ...(cancelled.length === 0
        ? []
        : [`Se cancelan ${cancelled.join(" y ")}, sin descontar nada.`]),
      ...(closure.activeWaitlistEntryCount === 0
        ? []
        : [
            closure.activeWaitlistEntryCount === 1
              ? "Sale de 1 lista de espera."
              : `Sale de ${closure.activeWaitlistEntryCount} listas de espera.`,
          ]),
      // FIX-090: a Plan already paid that has not started ends too
      // (walkthrough n.º 78). With none in force it is the Plan `ends` names.
      ...(subscription.startsLater === true ||
      subscription.nextSubscription == null
        ? []
        : [
            `Su próximo plan ${subscription.nextSubscription.planName}, ya pagado, que empezaba el ${formatListDate(subscription.nextSubscription.startsOn)}, también termina, sin reembolso.`,
          ]),
    ],
  };
};
