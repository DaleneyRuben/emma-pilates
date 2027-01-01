import { useQuery } from "@tanstack/react-query";
import { CatchBoundary, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { currentSessionQueryOptions } from "../session/session-queries";
import { pageNameOf, pageTitleOf } from "../app/navigation";
import { useDocumentTitle } from "../app/use-document-title";
import { PageRecoveryState } from "../components/page/page-recovery-state";
import { Leaf } from "../components/page/leaf";
import { PageNameContext } from "../components/page/page-name-context";
import { PageTabsContext } from "../components/page/page-tabs-context";
import { activeBranchesQueryOptions } from "./branch/branch-queries";
import { BranchProvider } from "./branch/branch-provider";
import { DestinationTabs } from "./destination-tabs";
import { Sidebar } from "./rail/sidebar";
import { TabBar } from "./rail/tab-bar";
import { TopBar } from "./top-bar";
import { useIsNarrowViewport } from "./use-media-query";

// Follow-up 345: on the laptop the side menu is a closed card and the page
// sits beside it on the studio's ground; on the phone the page fills the
// screen above a floating tab bar. The leaf is Inicio's alone. A page that
// throws while drawing is replaced by the recovery state inside the main
// area (WEB-032); Reintentar resets it, and so does another page's match
// once it is committed (the location moves before the matches do, so the
// pathname would reset the boundary onto the page that just failed).
const noBranches: never[] = [];
const tabs = <DestinationTabs />;

// Moving to another page puts focus on its content, so a keyboard or screen
// reader user does not start again from the top of the rail; the first page
// keeps the browser's own focus.
function useFocusContentOnNavigation(
  main: React.RefObject<HTMLElement | null>,
) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    main.current?.focus();
  }, [main, pathname]);
  return pathname;
}

export function AdminShell({
  children = <Outlet />,
}: {
  /** What the shell frames when the address is none of its pages. */
  children?: ReactNode;
}) {
  const narrow = useIsNarrowViewport();
  const branches = useQuery(activeBranchesQueryOptions());
  const accountId = useQuery(currentSessionQueryOptions()).data?.accountId;
  const main = useRef<HTMLElement>(null);
  const pathname = useFocusContentOnNavigation(main);
  useDocumentTitle(pageTitleOf(pathname));
  const pageKey = useRouterState({
    select: (state) => state.matches.at(-1)?.id,
  });

  return (
    <BranchProvider
      accountId={accountId}
      branches={branches.data ?? noBranches}
      status={branches.status}
    >
      <PageNameContext.Provider value={pageNameOf(pathname)}>
        <a
          href="#contenido"
          className="sr-only tipo-boton-chico text-sobre-primario focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:inline-flex focus:h-11 focus:items-center focus:rounded-full focus:bg-primario focus:px-4 focus:shadow-foco-solido"
        >
          Saltar al contenido
        </a>
        <div className="relative flex min-h-svh overflow-x-clip fondo-marca text-texto md:gap-7 md:pt-4 md:pr-10 md:pb-4 md:pl-4">
          {pathname === "/" ? <Leaf /> : null}
          {narrow ? null : <Sidebar />}
          <div className="relative flex min-w-0 flex-1 flex-col gap-3 max-md:px-columna pt-[22px] pb-[132px] md:gap-5 md:px-0 md:pt-1.5 md:pb-4">
            <TopBar />
            <main
              id="contenido"
              ref={main}
              tabIndex={-1}
              className="flex min-w-0 flex-1 flex-col outline-none focus-visible:shadow-none"
            >
              <PageTabsContext.Provider value={tabs}>
                <CatchBoundary
                  getResetKey={() => pageKey}
                  errorComponent={PageRecoveryState}
                >
                  {children}
                </CatchBoundary>
              </PageTabsContext.Provider>
            </main>
          </div>
          {narrow ? <TabBar /> : null}
        </div>
      </PageNameContext.Provider>
    </BranchProvider>
  );
}
