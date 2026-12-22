import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import type { Destination, Place } from "../../app/navigation";
import { cn } from "../../lib/cn";
import { CountTag } from "./count-tag";
import { DestinationIcon } from "./destination-icon";
import { countedName, type Rail } from "./use-rail";

const rowClass =
  "flex items-center gap-3 rounded-control px-3 text-texto hover:bg-superficie-hundida focus-visible:shadow-foco";
const currentClass =
  "bg-primario tipo-compacto-500 text-sobre-primario hover:bg-primario focus-visible:shadow-foco-solido";

// Follow-up 345 (P7): a destination of the side menu. The open one lists its
// pages under it, the current page solid Rosa profundo; its count then sits
// on the page that has it.
export function NavRow({
  destination,
  place,
  countOf,
  destinationCount,
}: {
  destination: Destination;
  place: Place | undefined;
} & Pick<Rail, "countOf" | "destinationCount">) {
  const here = place?.destination.label === destination.label;
  const open = here && destination.tabs.length > 1;
  const count = open ? undefined : destinationCount(destination);

  return (
    <>
      <Link
        to={destination.tabs[0]?.to ?? "/"}
        activeOptions={{ exact: true, includeSearch: false }}
        // The router marks the link itself on the destination's first page.
        aria-current={here ? (open ? "true" : "page") : undefined}
        aria-label={countedName(destination.label, count)}
        className={cn(
          rowClass,
          "min-h-11 tipo-compacto",
          open && "tipo-compacto-500",
          here && !open && currentClass,
        )}
      >
        <DestinationIcon icon={destination.icon} size={20} />
        <span className="flex-1">{destination.label}</span>
        {count === undefined ? null : (
          <CountTag value={count.value} onCurrent={here} />
        )}
        {open ? (
          <ChevronDown size={16} strokeWidth={1.7} aria-hidden="true" />
        ) : null}
      </Link>
      {open ? (
        <nav
          aria-label={`Páginas de ${destination.label}`}
          className="flex flex-col gap-1"
        >
          {destination.tabs.map((tab) => {
            const current = tab.to === place.tab.to;
            const waiting = countOf(tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                activeOptions={{ exact: true, includeSearch: false }}
                aria-current={current ? "page" : undefined}
                aria-label={countedName(tab.label, waiting)}
                className={cn(
                  rowClass,
                  "min-h-10 pl-11 tipo-compacto",
                  current && currentClass,
                )}
              >
                <span className="flex-1">{tab.label}</span>
                {waiting === undefined ? null : (
                  <CountTag value={waiting.value} onCurrent={current} />
                )}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </>
  );
}
