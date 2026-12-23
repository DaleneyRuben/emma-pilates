import { useLayoutEffect, useRef } from "react";
import { AccountCell } from "../account/account-cell";
import { NavRow } from "./nav-row";
import { useRail } from "./use-rail";

// Follow-up 345 (RW-marco): the laptop's menu, a closed light card as tall
// as the window that stays in view while the page scrolls, with the
// signed-in person at its foot.
export function Sidebar() {
  const { destinations, place, countOf, destinationCount } = useRail();
  const list = useRef<HTMLElement>(null);
  const here = place?.tab.to;

  // On a low window the menu scrolls: the current page is always in view.
  // Only the menu moves, never the page.
  useLayoutEffect(() => {
    const menu = list.current;
    const current = menu?.querySelector('[aria-current="page"]');
    if (!menu || !current) return;
    const hidden =
      current.getBoundingClientRect().bottom -
      menu.getBoundingClientRect().bottom;
    if (hidden > 0) menu.scrollTop += hidden + 2;
  }, [here]);

  return (
    <div className="sticky top-4 flex h-[calc(100svh-32px)] w-[248px] shrink-0 flex-col self-start rounded-tarjeta border border-borde bg-superficie px-2.5 pt-5 pb-[5px]">
      <nav
        ref={list}
        aria-label="Secciones"
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-0.5"
      >
        <span className="px-3 pb-[18px] tipo-titulo-bloque">
          Emma Pilates Studio
        </span>
        {destinations.map((destination) => (
          <NavRow
            key={destination.label}
            destination={destination}
            place={place}
            countOf={countOf}
            destinationCount={destinationCount}
          />
        ))}
      </nav>
      <div className="mx-0.5 mt-2 border-t border-borde pt-1">
        <div className="-mx-2">
          <AccountCell />
        </div>
      </div>
    </div>
  );
}
