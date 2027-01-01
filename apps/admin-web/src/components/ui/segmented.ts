// The selector (follow-up 345): a pill with a fine line around equal parts;
// the chosen part is solid Rosa profundo. Each part is at least as wide as
// its words, and the row slides where they do not fit. Page views and a panel's tabs use
// it, and a count rides on a part as a small round tag.
export const segmentedBarClass =
  "flex max-w-full min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none] rounded-full border border-borde bg-superficie p-1";

export const segmentClass =
  "inline-flex h-11 min-w-max flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-3 tipo-boton-chico whitespace-nowrap text-texto hover:bg-superficie-hundida focus-visible:shadow-foco";

export const segmentCurrentClass =
  "bg-primario text-sobre-primario hover:bg-primario focus-visible:shadow-foco-solido";

export const segmentBadgeClass =
  "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 tipo-pastilla tabular";
