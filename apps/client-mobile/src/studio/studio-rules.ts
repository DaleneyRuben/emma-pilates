import { useGetCurrentClientSubscription } from "@pilates/api-contracts";
import { formatCancellationWindow, useStudioRules } from "@pilates/mobile-core";

import { holdsPaidPlan, isGuestPass } from "../booking/booked-subscription";

import type { Rule } from "./rule-row";
import type { WelcomeDrawingName } from "./welcome-drawings";

// Follow-up 332 (M1, M0, M2): the studio's rules in the owner's words.
// ADR-0016: a late cancellation is allowed and deducts the class.
// Round 2 (C27, C28): one short line per rule, none where the title says it.

/** `sentence` says the tip in one line, where it stands without its title. */
export const firstClassTips = {
  arrive: {
    icon: "walk",
    title: "Llega 5 a 10 minutos antes",
    detail: "Hay 10 minutos de tolerancia.",
    sentence: "Llega 5 a 10 min antes. Hay 10 min de tolerancia.",
  },
  socks: {
    icon: "sock",
    title: "Trae medias antideslizantes",
    detail: "Son obligatorias.",
    sentence: "Trae medias antideslizantes: son obligatorias.",
  },
  tell: {
    icon: "heart",
    title: "Cuéntale a la instructora",
    detail: "Si tienes una lesión o estás embarazada.",
  },
} as const satisfies Record<string, Rule & { sentence?: string }>;

/**
 * BG-1: classes and Evaluations close at the studio's Cancellation Window
 * («2 h 30» today), read from the Studio Rules. Unknown (null) while they load
 * or when they fail: the rules that name it are left out rather than guessed.
 */
export function useCancellationWindow(fetcher: typeof globalThis.fetch): string | null {
  const minutes = useStudioRules(fetcher)?.cancellationWindowMinutes;
  return minutes === undefined ? null : formatCancellationWindow(minutes);
}

/**
 * Follow-up 337c (owner, C27b, C28b): a Client on her Guest Pass, with no paid
 * Plan a class returns to. False until her plan is read.
 */
export function useIsGuest(fetcher: typeof globalThis.fetch): boolean {
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  // A Plan bought over her pass waits as the next one (FIX-019): she has a plan.
  return (
    view !== null &&
    !holdsPaidPlan(view) &&
    isGuestPass(view.subscription ?? null) &&
    (view.nextSubscription == null || isGuestPass(view.nextSubscription))
  );
}

/** What an on-time cancel keeps: the class for a plan, another class for a pass. */
const keptByGuest = "Así podrás reservar otra clase.";

const cancelRule = (window: string, detail: string): Rule => ({
  icon: "back",
  title: `Cancela hasta ${window} antes`,
  detail,
});

/** A step of the welcome's path, with its drawing. */
export type WelcomeStep = { detail: string; drawing: WelcomeDrawingName; title: string };

/** M0 (follow-up 361): the steps to the first class; C27b: a guest keeps another class. */
export function welcomeSteps(window: string | null, guest = false): readonly WelcomeStep[] {
  const { arrive, socks } = firstClassTips;
  return [
    { detail: socks.detail, drawing: "socks", title: socks.title },
    { detail: arrive.detail, drawing: "clock", title: arrive.title },
    ...(window === null
      ? []
      : [
          {
            detail: guest ? "Así podrás reservar otra clase." : "Así la clase vuelve a tu plan.",
            drawing: "calendar" as const,
            title: `Cancela hasta ${window} antes`,
          },
        ]),
  ];
}

/** A section lists its rules, or C28b's one line until she has a plan. */
type RuleSection = { title: string; rules: readonly Rule[]; note?: string };

/** M1: every rule, by section; C28b speaks of a guest's pass. */
export function studioRuleSections(
  window: string | null,
  guest = false,
  freeClassesPerMonth?: number,
): readonly RuleSection[] {
  return [
    {
      title: "Tus reservas",
      rules: [
        ...(window === null
          ? []
          : [cancelRule(window, guest ? keptByGuest : "La clase vuelve a tu plan.")]),
        {
          icon: "clock",
          title: guest ? "Si cancelas después, la pierdes" : "Si cancelas después, se descuenta",
          detail: "Tu lugar pasa a la lista de espera.",
        },
        {
          icon: "calendar",
          title: guest
            ? "Si faltas, pierdes tu clase de invitada"
            : "Si faltas, la clase se descuenta",
        },
        {
          icon: "list",
          title: "Clase llena: únete a la lista de espera",
          detail: "Si hay lugar, te reservamos y te avisamos.",
        },
      ],
    },
    guest
      ? { title: "Tu plan", rules: [], note: "Cuando compres tu plan, verás aquí sus reglas" }
      : {
          title: "Tu plan",
          rules: [
            {
              icon: "calendarDots",
              title: "Sin límite de clases por semana",
              detail: "Cada plan recomienda cuántas tomar.",
            },
            {
              icon: "circlePause",
              id: "pause",
              title: "Pausa tu plan una vez",
              detail: "En planes de 90 días, hasta 15 días. Tu plan se alarga.",
            },
          ],
        },
    {
      title: "En el estudio",
      rules: [
        { icon: "sock", title: "Medias antideslizantes obligatorias" },
        {
          icon: "walk",
          title: "Llega 5 a 10 minutos antes",
          detail: "Tolerancia: 10 min. Después se pierde.",
        },
        {
          icon: "heart",
          title: "¿Una lesión o estás embarazada?",
          detail: "Avísale a la instructora.",
        },
      ],
    },
    {
      title: "Lo demás",
      rules: [
        ...(window === null
          ? []
          : [
              {
                icon: "leaf",
                title: "Evaluación nutricional",
                detail: `Reserva y cancela hasta ${window} antes.`,
              } as const,
            ]),
        {
          icon: "gift",
          title: "Invita a una amiga",
          // R22: the studio sets the number; an older API sends none.
          ...(freeClassesPerMonth === undefined
            ? {}
            : {
                detail: `Con un plan, regalas ${freeClassesPerMonth === 1 ? "1 clase" : `${freeClassesPerMonth} clases`} gratis por mes.`,
              }),
        },
      ],
    },
  ];
}
