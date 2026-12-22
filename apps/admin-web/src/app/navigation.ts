import type { AdminRole } from "../session/admin-role";

/**
 * The admin web's structure: nine destinations (follow-up 232) in the side
 * menu, each destination's pages under it while it is open (345, P7), and a
 * page's own views (Sueldos, Insumos) as a selector under its title. The
 * phone has five tabs and the rest in «Más». Every page is a typed route; never "Descuentos" (ADR-0007).
 */
export type AdminPath =
  | "/"
  | "/horario"
  | "/horario/nutricion"
  | "/clientas"
  | "/clientas/para-contactar"
  | "/clientas/congelamientos"
  | "/promociones"
  | "/promociones/clases-de-campana"
  | "/promociones/referidos"
  | "/comentarios"
  | "/dinero/pagos"
  | "/dinero/caja"
  | "/dinero/sueldos"
  | "/dinero/sueldos/pagados"
  | "/dinero/gastos"
  | "/estudio/personal"
  | "/estudio/insumos"
  | "/estudio/insumos/retiros"
  | "/estudio/equipos"
  | "/informes"
  | "/informes/dinero"
  | "/informes/simulador"
  | "/ajustes/tipos-de-clase"
  | "/ajustes/planes"
  | "/ajustes/sucursales"
  | "/ajustes/reglas-del-estudio"
  | "/ajustes/qr-del-estudio"
  | "/mas";

export type NavigationItem = {
  /** The page's or view's label in the menu. */
  label: string;
  /** Its name out of the menu, where the label alone says too little. */
  title?: string;
  to: AdminPath;
  /**
   * A studio-wide page: the top bar shows «Todo el estudio» instead of the
   * Branch selector (follow-up 233, «Rules the boards follow»).
   */
  studioWide?: true;
  /** A dense list page (design system → List pages) with page-and-offset search. */
  list?: true;
  /** A count beside the tab, also summed onto its destination in the rail. */
  badge?: "pendingPayments" | "lowStock" | "contactAlerts";
  /**
   * The tab's other views, drawn after it (named `viewLabel`) as a switch
   * under the tabs; each view keeps the tab marked.
   */
  views?: readonly NavigationItem[];
  viewLabel?: string;
  /**
   * The page brings its own Branch selector with «Todas las sucursales»
   * (AW16), so the top bar shows a note instead of the shell's.
   */
  ownBranchFilter?: true;
  /** Open to the Coordinator too (ADR-0102, ADR-0108): operations, never money. */
  coordinator?: true;
};

export type DestinationIcon =
  | "inicio"
  | "horario"
  | "clientas"
  | "promociones"
  | "comentarios"
  | "dinero"
  | "estudio"
  | "informes"
  | "ajustes";

export type Destination = {
  label: string;
  icon: DestinationIcon;
  /**
   * The phone switches between its pages under the title: a selector of
   * equal parts, or a row of chips that slides. Without it, «Más» lists them.
   */
  phonePages?: "selector" | "chips";
  /** Its pages, listed in the menu when more than one is open to the Role. */
  tabs: readonly NavigationItem[];
};

export const destinations: readonly Destination[] = [
  {
    label: "Inicio",
    icon: "inicio",
    tabs: [{ label: "Inicio", to: "/", coordinator: true }],
  },
  {
    label: "Horario",
    icon: "horario",
    phonePages: "selector",
    tabs: [
      {
        label: "Clases",
        title: "Horario",
        to: "/horario",
        coordinator: true,
      },
      {
        label: "Nutrición",
        to: "/horario/nutricion",
        list: true,
        coordinator: true,
      },
    ],
  },
  {
    label: "Clientas",
    icon: "clientas",
    tabs: [
      {
        label: "Todas",
        title: "Clientas",
        to: "/clientas",
        list: true,
        studioWide: true,
        coordinator: true,
      },
      {
        label: "Para contactar",
        to: "/clientas/para-contactar",
        studioWide: true,
        badge: "contactAlerts",
        coordinator: true,
      },
      {
        label: "Congelamientos",
        to: "/clientas/congelamientos",
        list: true,
        studioWide: true,
        coordinator: true,
      },
    ],
  },
  {
    label: "Promociones",
    icon: "promociones",
    phonePages: "selector",
    tabs: [
      // AW17 is the one list drawn as cards, unpaged, because its order is
      // what the page edits.
      {
        label: "Carrusel",
        title: "Promociones",
        to: "/promociones",
        studioWide: true,
        coordinator: true,
      },
      {
        label: "Clases de campaña",
        to: "/promociones/clases-de-campana",
        studioWide: true,
      },
      {
        label: "Referidos",
        to: "/promociones/referidos",
        list: true,
        studioWide: true,
        coordinator: true,
      },
    ],
  },
  {
    label: "Comentarios",
    icon: "comentarios",
    // AW38 (REL-012): «Enviar comentarios» from both apps.
    tabs: [
      {
        label: "Comentarios",
        to: "/comentarios",
        list: true,
        studioWide: true,
        coordinator: true,
      },
    ],
  },
  {
    label: "Dinero",
    icon: "dinero",
    tabs: [
      {
        label: "Pagos",
        to: "/dinero/pagos",
        list: true,
        badge: "pendingPayments",
        studioWide: true,
      },
      { label: "Caja", to: "/dinero/caja" },
      {
        label: "Sueldos",
        to: "/dinero/sueldos",
        studioWide: true,
        viewLabel: "Personal",
        views: [
          {
            label: "Pagados",
            to: "/dinero/sueldos/pagados",
            list: true,
            studioWide: true,
          },
        ],
      },
      {
        label: "Gastos",
        to: "/dinero/gastos",
        list: true,
      },
    ],
  },
  {
    label: "Estudio",
    icon: "estudio",
    tabs: [
      {
        label: "Personal",
        to: "/estudio/personal",
        list: true,
        studioWide: true,
        coordinator: true,
      },
      {
        label: "Insumos",
        to: "/estudio/insumos",
        list: true,
        badge: "lowStock",
        viewLabel: "Stock",
        coordinator: true,
        views: [
          {
            label: "Movimientos",
            to: "/estudio/insumos/retiros",
            coordinator: true,
          },
        ],
      },
      { label: "Equipos", to: "/estudio/equipos", coordinator: true },
    ],
  },
  {
    label: "Informes",
    icon: "informes",
    phonePages: "selector",
    tabs: [
      { label: "El mes", to: "/informes", studioWide: true, coordinator: true },
      { label: "Dinero", to: "/informes/dinero", ownBranchFilter: true },
      { label: "Simulador", to: "/informes/simulador", studioWide: true },
    ],
  },
  {
    label: "Ajustes",
    icon: "ajustes",
    phonePages: "chips",
    tabs: [
      {
        label: "Tipos de clase",
        to: "/ajustes/tipos-de-clase",
        list: true,
        studioWide: true,
      },
      { label: "Planes", to: "/ajustes/planes", list: true, studioWide: true },
      {
        label: "Sucursales",
        to: "/ajustes/sucursales",
        list: true,
        studioWide: true,
      },
      {
        label: "Reglas del estudio",
        to: "/ajustes/reglas-del-estudio",
        studioWide: true,
        coordinator: true,
      },
      // WEB-038: where clients send money, so the Administrator's alone.
      {
        label: "QR del estudio",
        to: "/ajustes/qr-del-estudio",
        studioWide: true,
      },
    ],
  },
];

/** Where a page sits: its destination, its tab, and itself (a tab or a view). */
export type Place = {
  destination: Destination;
  tab: NavigationItem;
  page: NavigationItem;
};

const places: readonly Place[] = destinations.flatMap((destination) =>
  destination.tabs.flatMap((tab) =>
    [tab, ...(tab.views ?? [])].map((page) => ({ destination, tab, page })),
  ),
);

/** Every page once: each tab, then its other views. */
export const navigationItems: readonly NavigationItem[] = places.map(
  (place) => place.page,
);

export const placeOf = (pathname: string): Place | undefined =>
  places.find((place) => place.page.to === pathname);

export const findNavigationItem = (
  pathname: string,
): NavigationItem | undefined => placeOf(pathname)?.page;

/** «Más», the phone's fifth tab: every page the other four do not open. */
export const morePath = "/mas";

/** What a panel's or a screen's «‹» says it goes back to. */
export const pageNameOf = (pathname: string): string | undefined => {
  if (pathname === morePath) return "Más";
  const place = placeOf(pathname);
  return place?.page.title ?? place?.tab.label;
};

/** The browser tab names the page: «Dinero · Pagos», or just «Inicio». */
export const pageTitleOf = (pathname: string): string | undefined => {
  if (pathname === morePath) return "Más";
  const place = placeOf(pathname);
  if (place === undefined) return undefined;
  return place.destination.tabs.length === 1
    ? place.destination.label
    : `${place.destination.label} · ${place.page.label}`;
};

/**
 * The Administrator sees every page. Anyone else holds no money and sees
 * only what ADR-0102 and ADR-0108 open to the Coordinator.
 */
const mayOpen = (item: NavigationItem, role: AdminRole): boolean =>
  role === "administrator" || item.coordinator === true;

/** The rail a Role sees: a destination with no open page is left out. */
export const destinationsFor = (role: AdminRole): readonly Destination[] =>
  destinations
    .map((destination) => ({
      ...destination,
      tabs: destination.tabs.filter((tab) => mayOpen(tab, role)),
    }))
    .filter((destination) => destination.tabs.length > 0);

/** Whether the Coordinator may open a page; the API refuses the rest. */
export const coordinatorMayOpen = (pathname: string): boolean => {
  if (pathname === morePath) return true;
  const place = placeOf(pathname);
  return (
    place !== undefined &&
    mayOpen(place.tab, "coordinator") &&
    mayOpen(place.page, "coordinator")
  );
};

/**
 * The old sidebar's addresses (and the bare destination roots) and the page
 * each now opens, so bookmarks and emailed links keep working.
 */
export const movedPaths: Readonly<
  Record<string, AdminPath | `${AdminPath}?${string}`>
> = {
  "/catalogo/tipos-de-clase": "/ajustes/tipos-de-clase",
  "/catalogo/planes": "/ajustes/planes",
  "/catalogo/sucursales": "/ajustes/sucursales",
  "/back-office/clientes": "/clientas",
  "/back-office/clientes/campana": "/promociones/clases-de-campana",
  "/back-office/para-contactar": "/clientas/para-contactar",
  // WEB-040: Fundadora is a chip on Todas, no longer a page.
  "/back-office/fundadoras": "/clientas?filter=founder",
  "/clientas/fundadoras": "/clientas?filter=founder",
  // FIX-065 (walkthrough finding 91): AW35 is Clientas' «Cuenta cerrada».
  "/promociones/contactos": "/clientas?filter=closed",
  "/back-office/congelamientos": "/clientas/congelamientos",
  "/back-office/pagos": "/dinero/pagos",
  "/back-office/caja": "/dinero/caja",
  "/back-office/insumos": "/estudio/insumos",
  "/back-office/insumos/retiros": "/estudio/insumos/retiros",
  "/back-office/equipos": "/estudio/equipos",
  "/back-office/evaluaciones-nutricionales": "/horario/nutricion",
  "/back-office/personal": "/estudio/personal",
  "/back-office/nomina": "/dinero/sueldos/pagados",
  "/back-office/pagos-instructoras": "/dinero/sueldos",
  "/back-office/pago-coordinadora": "/dinero/sueldos",
  "/dinero/sueldos/coordinadora": "/dinero/sueldos",
  "/back-office/gastos": "/dinero/gastos",
  "/back-office/categorias-de-gasto": "/dinero/gastos",
  "/dinero/gastos/categorias": "/dinero/gastos",
  "/reporte": "/informes/dinero",
  "/reporte/indicadores": "/informes",
  "/recomendaciones": "/informes",
  "/informes/recomendaciones": "/informes",
  "/simulador": "/informes/simulador",
  "/reglas-del-estudio": "/ajustes/reglas-del-estudio",
  "/dinero": "/dinero/pagos",
  "/estudio": "/estudio/personal",
  "/ajustes": "/ajustes/tipos-de-clase",
};

/**
 * FIX-090: «Dinero · Pagos», the section an address belongs to, as the
 * Coordinator's «sin acceso» notice names it; undefined for any other path.
 */
export const sectionNameOf = (pathname: string): string | undefined => {
  const moved = movedPaths[pathname]?.split("?")[0];
  const place = placeOf(moved ?? pathname);
  if (place === undefined) return undefined;
  return place.destination.tabs.length === 1
    ? place.destination.label
    : `${place.destination.label} · ${place.tab.label}`;
};
