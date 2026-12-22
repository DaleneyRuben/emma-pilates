import { AccountCell } from "../account/account-cell";
import { NavRow } from "./nav-row";
import { useRail } from "./use-rail";

// Follow-up 345 (RW-marco): the laptop's menu, a closed light card as tall
// as the window that stays in view while the page scrolls, with the
// signed-in person at its foot.
export function Sidebar() {
  const { destinations, place, countOf, destinationCount } = useRail();

  return (
    <div className="sticky top-4 flex h-[calc(100svh-32px)] w-[248px] shrink-0 flex-col self-start rounded-tarjeta bg-superficie px-3 pt-[22px] pb-1.5 shadow-tarjeta">
      <nav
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
      <div className="mt-2 border-t border-borde pt-1">
        <AccountCell />
      </div>
    </div>
  );
}
