import { screenTitles } from "../ui/previous-screen-label";
import { roleTabs } from "./staff-screen-groups";

/**
 * Routes whose screen is titled by its data (a Client's name, a class, a
 * statement): their screen passes the back label itself or opens nothing.
 */
const titledByData = new Set([
  "AvailabilityBlockForm",
  "ClassRoster",
  "ClientBookings",
  "ClientContacts",
  "ClientHistory",
  "ClientOverview",
  "DaysOffRequest",
  "EquipmentFault",
  "PayGroup",
  "Reschedule",
  "ReviewPayment",
  "Roster",
  "SalaryLines",
  "SalaryPayoutQr",
  "SessionDetail",
]);

// Tester NEW-B: a route missing from the table leaves the back chip empty.
describe("screenTitles", () => {
  const routes = [
    ...new Set(
      Object.values(roleTabs).flatMap((tabs) => tabs.flatMap((tab) => Object.keys(tab.screens))),
    ),
  ].sort();

  it.each(routes)("names %s or leaves it to its data", (route) => {
    expect(route in screenTitles || titledByData.has(route)).toBe(true);
  });

  it("lists no route both ways", () => {
    expect([...titledByData].filter((route) => route in screenTitles)).toEqual([]);
  });
});
