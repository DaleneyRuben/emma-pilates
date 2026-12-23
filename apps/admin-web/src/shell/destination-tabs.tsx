import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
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
                  : cn(segmentClass, "max-md:flex-auto max-md:px-2")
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
