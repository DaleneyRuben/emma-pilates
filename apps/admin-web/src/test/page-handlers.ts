import { http } from "msw";
import { page } from "./booking-handlers";
import {
  categoriesHandler,
  expensePage,
  expenseMonthHandler,
  pendingExpensesHandler,
  expensesPath,
} from "./expense-fixtures";
import { apiUrl, jsonResponse } from "./msw";
import { firstClassList } from "./first-class-fixtures";
import { plansEndingList } from "./plans-ending-fixtures";
import { unfinishedPurchaseList } from "./unfinished-purchase-fixtures";
import {
  evaluationPage,
  evaluationsPath,
  referralPage,
  referralsPath,
} from "./oversight-fixtures";
import { clientPage, clientsPath, staffMembersPath } from "./people-fixtures";
import { promotionList } from "./promotion-fixtures";

// A spec that lands on or walks to a page for the shell's sake (the sidebar
// marker, the session guard, the Branch selector, a badge) answers that
// page's own reads with empty lists, so none goes unhandled while the test
// still runs (WEB-018). A page's behaviour is its own spec's business, with
// handlers of its own registered after these.
export const emptyPageHandlers = () => [
  promotionList([]),
  http.get(apiUrl(expensesPath), () => jsonResponse(expensePage([]))),
  categoriesHandler(() => []),
  expenseMonthHandler(),
  pendingExpensesHandler(),
  http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([]))),
  http.get(apiUrl("/api/v1/administrator/contact-alerts"), () =>
    jsonResponse({ items: [], totalItems: 0 }),
  ),
  unfinishedPurchaseList([]),
  firstClassList([]),
  plansEndingList([]),
  http.get(apiUrl(referralsPath), () => jsonResponse(referralPage([]))),
  http.get(apiUrl("/api/v1/administrator/founder-memberships"), () =>
    jsonResponse({ items: [], granted: 0, places: 40 }),
  ),
  http.get(apiUrl(evaluationsPath), () => jsonResponse(evaluationPage([]))),
  http.get(apiUrl(staffMembersPath), () => jsonResponse(page([]))),
];
