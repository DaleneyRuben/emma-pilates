import { formatCancellationWindow, useStudioRules } from "@pilates/mobile-core";

import type { Rule } from "./rule-row";

// Follow-up 332 (M1, M0, M2): the studio's rules in the owner's words.
// ADR-0016: a late cancellation is allowed and deducts the class.
// Round 2 (C27, C28): one short line per rule, none where the title says it.

export const firstClassTips = {
  arrive: {
    icon: "walk",
    title: "Llega 5 a 10 minutos antes",
    detail: "Hay 10 minutos de tolerancia.",
  },
  socks: {
    icon: "sock",
    title: "Trae medias antideslizantes",
    detail: "Son obligatorias.",
  },
  tell: {
    icon: "heart",
    title: "Cuéntale a la instructora",
    detail: "Si tienes una lesión o estás embarazada.",
  },
} as const satisfies Record<string, Rule>;

/**
 * BG-1: classes and Evaluations close at the studio's Cancellation Window
 * («2 h 30» today), read from the Studio Rules. Unknown (null) while they load
 * or when they fail: the rules that name it are left out rather than guessed.
 */
export function useCancellationWindow(fetcher: typeof globalThis.fetch): string | null {
  const minutes = useStudioRules(fetcher)?.cancellationWindowMinutes;
  return minutes === undefined ? null : formatCancellationWindow(minutes);
}

const cancelRule = (window: string, detail: string): Rule => ({
  icon: "refresh",
  title: `Cancela hasta ${window} antes`,
  detail,
});

/** M0: three things for the first class. */
export function welcomeTips(window: string | null): readonly Rule[] {
  return [
    firstClassTips.socks,
    firstClassTips.arrive,
    ...(window === null ? [] : [cancelRule(window, "Así la clase vuelve a tu plan.")]),
  ];
}

type RuleSection = { title: string; rules: readonly Rule[] };

/** M1: every rule, by section. */
export function studioRuleSections(window: string | null): readonly RuleSection[] {
  return [
    {
      title: "Tus reservas",
      rules: [
        ...(window === null ? [] : [cancelRule(window, "La clase vuelve a tu plan.")]),
        {
          icon: "clock",
          title: "Si cancelas después, se descuenta",
          detail: "Tu lugar pasa a la lista de espera.",
        },
        { icon: "calendar", title: "Si faltas, la clase se descuenta" },
        {
          icon: "list",
          title: "Clase llena: únete a la lista de espera",
          detail: "No usa clases. Te avisamos si hay lugar.",
        },
      ],
    },
    {
      title: "Tu plan",
      rules: [
        {
          icon: "calendar",
          title: "Sin límite de clases por semana",
          detail: "Cada plan recomienda cuántas tomar.",
        },
        {
          icon: "snowflake",
          title: "Congela tu plan una vez",
          detail: "Hasta 15 días: tu plan se alarga.",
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
          detail: "Una amiga al mes: clase de regalo.",
        },
      ],
    },
  ];
}
