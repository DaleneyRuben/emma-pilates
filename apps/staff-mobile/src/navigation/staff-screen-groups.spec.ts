import { roleTabs, taskRoutes } from "./staff-screen-groups";

type Role = keyof typeof roleTabs;

const tabNames = (role: Role) => roleTabs[role].map((tab) => tab.name);
const stack = (role: Role, tabName: string) =>
  Object.keys(roleTabs[role].find((tab) => tab.name === tabName)?.screens ?? {});

// Redesign round 2 (implementation plan P0C, items 1–2): the tabs and the
// routes the phase 1 screens open.
describe("the Staff tabs and their stacks", () => {
  it("gives the Coordinator Inicio · Clientas · Horario · Mis pagos · Perfil (E-K06)", () => {
    expect(tabNames("coordinator")).toEqual([
      "HomeTab",
      "ClientsTab",
      "ScheduleTab",
      "PayTab",
      "ProfileTab",
    ]);
  });

  it("opens what waits for the Coordinator from her Inicio", () => {
    expect(stack("coordinator", "HomeTab")[0]).toBe("CoordinatorHome");
    expect(stack("coordinator", "HomeTab")).toEqual(
      expect.arrayContaining([
        "ContactList",
        "Freezes",
        "ReviewFreeze",
        "EquipmentFaults",
        "EquipmentFault",
        "Invoices",
        "Invoice",
        "DaysOffRequest",
        "Notifications",
      ]),
    );
  });

  it("lets the Coordinator sell and see a Client's contacts from her file", () => {
    expect(stack("coordinator", "ClientsTab")).toEqual(
      expect.arrayContaining([
        "ClientOverview",
        "ClientContacts",
        "SelectPlan",
        "ConfirmCashPayment",
      ]),
    );
  });

  // Follow-up 347: a health pause opens from her file and from Pausas, never for reception.
  it.each([
    ["administrator", "PaymentsTab"],
    ["coordinator", "HomeTab"],
    ["administrator", "ClientsTab"],
    ["coordinator", "ClientsTab"],
  ] as const)("opens a health pause from the %s's %s", (role, tab) => {
    const steps = ["HealthPauseDetail", "ChangeHealthPause", "HealthPauseReview"];
    expect(stack(role, tab)).toEqual(expect.arrayContaining(steps));
    expect(stack("assistant", "ClientsTab")).not.toEqual(expect.arrayContaining(steps));
    for (const step of [...steps, "HealthPause"]) expect(taskRoutes.has(step)).toBe(true);
  });

  // E-K06 / E-C01: the Coordinator's «Facturas por subir» is on her Inicio,
  // never in Clientas, where the Assistant and the Administrator keep it.
  it("keeps Facturas out of the Coordinator's Clientas", () => {
    expect(stack("coordinator", "ClientsTab")).not.toContain("Invoices");
    expect(stack("assistant", "ClientsTab")).toContain("Invoices");
    expect(stack("administrator", "ClientsTab")).toContain("Invoices");
  });

  it("keeps the Administrator's home first, with her new reviews over it", () => {
    expect(tabNames("administrator")[0]).toBe("PaymentsTab");
    expect(stack("administrator", "PaymentsTab")[0]).toBe("Payments");
    expect(stack("administrator", "PaymentsTab")).toEqual(
      expect.arrayContaining([
        "AttendanceReviews",
        "AttendanceReview",
        "DaysOffRequest",
        "SaleMistake",
      ]),
    );
  });

  it.each([
    ["assistant", "TodayTab"],
    ["assistant", "ScheduleTab"],
    ["administrator", "ScheduleTab"],
    ["coordinator", "ScheduleTab"],
  ] as const)("opens a class roster from the %s's %s", (role, tab) => {
    expect(stack(role, tab)).toContain("ClassRoster");
  });

  it.each(["administrator", "coordinator"] as const)(
    "opens an evaluation of the day from the %s's Horario",
    (role) => {
      expect(stack(role, "ScheduleTab")).toContain("EvaluationDetail");
    },
  );

  it.each(["trainer", "assistant"] as const)("reports a fault from the %s's Perfil", (role) => {
    expect(stack(role, "ProfileTab")).toEqual(
      expect.arrayContaining(["FaultBranchPicker", "ReportFault"]),
    );
  });

  it("asks for days off from the Nutritionist's Disponibilidad", () => {
    expect(stack("nutritionist", "AvailabilityTab")).toContain("RequestDaysOff");
  });

  it("drops the Coordinator's Para contactar tab", () => {
    expect(tabNames("coordinator")).not.toContain("ContactsTab");
  });

  it.each([
    "FaultBranchPicker",
    "RequestDaysOff",
    "AttendanceReviews",
    "AttendanceReview",
    "DaysOffRequest",
    "SaleMistake",
    "EvaluationDetail",
  ])("hides the tab bar inside %s, as its board draws it", (route) => {
    expect(taskRoutes.has(route)).toBe(true);
  });

  it("keeps the tab bar on a class roster (E-H12)", () => {
    expect(taskRoutes.has("ClassRoster")).toBe(false);
  });
});
