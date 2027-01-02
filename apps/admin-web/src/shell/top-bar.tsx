import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { MapPin, Search } from "../components/ui/icons";
import { useState } from "react";
import { findNavigationItem, morePath } from "../app/navigation";
import { backClass, useBackName } from "../components/page/back";
import { BackLabel } from "../components/page/back-label";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "../components/ui/sheet";
import { reportBranchesQueryOptions } from "../report/report-queries";
import { AccountCell } from "./account/account-cell";
import { BranchSelector } from "./branch/branch-selector";
import { roundPillClass } from "./pill";
import { GlobalSearch } from "./search/global-search";
import { useIsNarrowViewport } from "./use-media-query";

/** On the phone the search is a screen of its own (RW-marco-buscar-cel). */
function PhoneSearch() {
  const [open, setOpen] = useState(false);
  const backName = useBackName();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger aria-label="Buscar una clienta" className={roundPillClass}>
        <Search size={20} aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        side="full"
        hideClose
        aria-describedby={undefined}
        className="gap-3 overflow-y-auto"
      >
        <SheetClose aria-label={backName} className={backClass}>
          <BackLabel />
        </SheetClose>
        <SheetTitle className="tipo-titulo-pagina">
          Buscar una clienta
        </SheetTitle>
        <GlobalSearch screen onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

/**
 * What a page that is not one Branch's covers: the whole studio, or the
 * Branch its own filter chose (RW-informes-dinero-sucursal, W11).
 */
function Coverage({ ownFilter }: { ownFilter: boolean }) {
  const chosen = useRouterState({
    select: ({ location }) => {
      const { branch, vista } = location.search as Record<string, unknown>;
      return ownFilter && vista !== "finanzas" && typeof branch === "string"
        ? branch
        : "all";
    },
  });
  const branches = useQuery({
    ...reportBranchesQueryOptions(),
    enabled: chosen !== "all",
  });
  const name = branches.data?.find((branch) => branch.id === chosen)?.name;
  const covered = chosen === "all" ? "Todo el estudio" : name;
  // Its name is still loading, or could not be read.
  if (covered === undefined) return null;
  return (
    <span className="inline-flex h-11 items-center gap-2 px-3.5 tipo-compacto-500 whitespace-nowrap">
      <MapPin size={16} aria-hidden="true" />
      {covered}
    </span>
  );
}

// The page's first line (345). Laptop: the search on the left; on the right
// the Branch, or «Todo el estudio» on a page that is not one Branch's
// (follow-up 233). Phone: the studio's name, the Branch where it counts and
// the search; on Inicio, the Branch and her account; nothing on «Más».
export function TopBar() {
  const narrow = useIsNarrowViewport();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const item = findNavigationItem(pathname);
  const wholeStudio =
    item?.ownBranchFilter === true || item?.studioWide === true;

  if (narrow) {
    if (pathname === morePath) return null;
    if (pathname === "/") {
      return (
        <header className="flex min-h-11 items-center justify-between gap-2.5">
          <BranchSelector />
          <AccountCell />
        </header>
      );
    }
    return (
      <header className="flex min-h-11 items-center gap-2 max-[374.98px]:gap-1.5">
        <span className="min-w-0 flex-auto tipo-titulo-seccion max-[374.98px]:tipo-marca">
          Emma Pilates Studio
        </span>
        {wholeStudio ? null : <BranchSelector compact />}
        <PhoneSearch />
      </header>
    );
  }

  return (
    <header className="flex min-h-11 items-center justify-between gap-3">
      <GlobalSearch />
      {wholeStudio ? (
        <Coverage ownFilter={item?.ownBranchFilter === true} />
      ) : (
        <BranchSelector />
      )}
    </header>
  );
}
