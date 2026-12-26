import { createRoute } from "@tanstack/react-router";
import { lazyPage } from "./lazy-page";
import { reportSearchSchema } from "../report/report-search";
import { optionalSearch } from "../components/table/pagination";
import { authenticatedRoute } from "./root-routes";

// AW16 (WEB-009): the report's Branch and range live in the address.
const reportRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/informes/dinero",
  validateSearch: optionalSearch(reportSearchSchema),
  component: lazyPage(() => import("../report/report-route"), "ReportRoute"),
});

const indicatorsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/informes",
  component: lazyPage(
    () => import("../indicators/indicators-route"),
    "IndicatorsRoute",
  ),
});

export const reportRoutes = [reportRoute, indicatorsRoute];
