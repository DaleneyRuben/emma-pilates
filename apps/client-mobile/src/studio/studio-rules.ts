import type { Rule } from "./rule-row";

// Follow-up 332 (M1, M0, M2): the studio's rules in the owner's words.
// ADR-0016: a late cancellation is allowed and deducts the class.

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

/** M0: three things for the first class. */
export const welcomeTips: readonly Rule[] = [
  { ...firstClassTips.socks, detail: "Son obligatorias, por tu seguridad." },
  firstClassTips.arrive,
  {
    icon: "refresh",
    title: "Cancela hasta 2 h 30 antes",
    detail: "Así la clase vuelve a tu plan.",
  },
];

/** M1: every rule, by section. */
export const studioRuleSections: readonly { title: string; rules: readonly Rule[] }[] = [
  {
    title: "Tus reservas",
    rules: [
      {
        icon: "refresh",
        title: "Cancela hasta 2 h 30 antes",
        detail: "La clase vuelve a tu plan.",
      },
      {
        icon: "clock",
        title: "Si cancelas después, se descuenta",
        detail: "Igual puedes cancelar: tu lugar pasa a la lista de espera.",
      },
      {
        icon: "calendar",
        title: "Si faltas, la clase se descuenta",
        detail: "Queda en tu historial como «No asististe».",
      },
      {
        icon: "list",
        title: "Clase llena: únete a la lista de espera",
        detail: "Te avisamos si se libera un lugar. Estar en la lista no usa clases.",
      },
    ],
  },
  {
    title: "Tu plan",
    rules: [
      {
        icon: "calendar",
        title: "Sin límite de clases por semana",
        detail:
          "Reserva las que quieras. Cada plan te recomienda cuántas tomar para ver resultados.",
      },
      {
        icon: "snowflake",
        title: "Congela tu plan una vez",
        detail: "Hasta 15 días. Tu plan se alarga esos días.",
      },
    ],
  },
  {
    title: "En el estudio",
    rules: [
      {
        icon: "sock",
        title: "Medias antideslizantes obligatorias",
        detail: "Son por tu seguridad en el reformer.",
      },
      {
        icon: "walk",
        title: "Llega 5 a 10 minutos antes",
        detail:
          "Hay 10 minutos de tolerancia: la clase empieza con el calentamiento. Después, se pierde la clase.",
      },
      {
        icon: "heart",
        title: "¿Una lesión o estás embarazada?",
        detail: "Avísale a la instructora antes de empezar: adapta los ejercicios para ti.",
      },
    ],
  },
  {
    title: "Lo demás",
    rules: [
      {
        icon: "leaf",
        title: "Evaluación nutricional",
        detail: "Reserva y cancela hasta 3 horas antes.",
      },
      {
        icon: "gift",
        title: "Invita a una amiga",
        detail: "Una amiga por mes toma una clase de regalo.",
      },
    ],
  },
];
