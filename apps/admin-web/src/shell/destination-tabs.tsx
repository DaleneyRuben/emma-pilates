import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { NavigationItem } from "../app/navigation";
import { chipClass, selectedClass } from "../components/ui/chip";
import {
  segmentClass,
  segmentCurrentClass,
  segmentedBarClass,
} from "../components/ui/segmented";
import { cn } from "../lib/cn";
import { countedName, useRail } from "./rail/use-rail";
import { useIsNarrowViewport } from "./use-media-query";

const slidingRowClass =
  "-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]";

// Follow-up 345 (P7): what a page switches between, under its title. The
// laptop's menu already lists the destination's pages, so only the phone
// draws them here, and only where the boards do; a page's own views
// (Sueldos, Insumos) are a selector at both sizes.
export function DestinationTabs() {
  const narrow = useIsNarrowViewport();
  const { destinations, place, countOf } = useRail();
  const row = useRef<HTMLElement>(null);
  const here = place?.tab.to;
  // 6-16: the open page's chip is in sight, without moving the page itself.
  useLayoutEffect(() => {
    const strip = row.current;
    const chip = strip?.querySelector<HTMLElement>("[aria-current=page]");
    if (strip == null || chip == null) return;
    strip.scrollLeft =
      chip.offsetLeft -
      strip.offsetLeft -
      (strip.clientWidth - chip.offsetWidth) / 2;
  }, [here, narrow]);
  if (place === undefined) return null;
  const phonePages = narrow ? place.destination.phonePages : undefined;
  const pages =
    phonePages === undefined
      ? []
      : (destinations.find((shown) => shown.label === place.destination.label)
          ?.tabs ?? []);
  const views =
    place.tab.views === undefined ? [] : [place.tab, ...place.tab.views];

  return (
    <>
      {pages.length > 1 ? (
        <nav
          ref={row}
          aria-label={`Páginas de ${place.destination.label}`}
          className={
            phonePages === "chips" ? slidingRowClass : segmentedBarClass
          }
        >
          {pages.map((page) => (
            <PageLink
              key={page.to}
              item={page}
              current={page.to === place.tab.to}
              label={countedName(page.label, countOf(page))}
              className={
                phonePages === "chips"
                  ? chipClass
                  : cn(
                      segmentClass,
                      "max-md:flex-auto max-md:px-2 max-md:max-[374.98px]:px-1.5",
                    )
              }
              currentClassName={
                phonePages === "chips" ? selectedClass : segmentCurrentClass
              }
            >
              {page.label}
            </PageLink>
          ))}
        </nav>
      ) : null}
      {views.length > 0 ? (
        <nav
          aria-label={`Vistas de ${place.tab.label}`}
          className={cn(segmentedBarClass, "md:w-[300px]")}
        >
          {views.map((view) => (
            <PageLink
              key={view.to}
              item={view}
              current={view.to === place.page.to}
              className={segmentClass}
              currentClassName={segmentCurrentClass}
            >
              {view === place.tab ? (view.viewLabel ?? view.label) : view.label}
            </PageLink>
          ))}
        </nav>
      ) : null}
    </>
  );
}

function PageLink({
  item,
  current,
  label,
  className,
  currentClassName,
  children,
}: {
  item: NavigationItem;
  current: boolean;
  label?: string;
  className: string;
  currentClassName: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: true, includeSearch: false }}
      aria-current={current ? "page" : undefined}
      aria-label={label}
      className={cn(className, current && currentClassName)}
    >
      {children}
    </Link>
  );
}
