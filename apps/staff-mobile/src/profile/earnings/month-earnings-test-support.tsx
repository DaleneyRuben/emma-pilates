import { MobileQueryProvider, Text } from "@pilates/mobile-core";
import { NavigationContainer, useRoute } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render } from "@testing-library/react-native";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";

import { StaffFetcherContext } from "../../staff-fetcher";
import { jsonResponse } from "../../test-support";
import { MonthEarningsScreen } from "./month-earnings-screen";

// Follow-up 339a «Lo que ganaste por mes», with the boards' sample (jue 17 dic 2026).

/** E-M10p: Daniela, weekly since lun 7 dic. */
export const danielaDecember = {
  month: "2026-12",
  totalCentavos: 143_000,
  paidCentavos: 39_000,
  pendingCentavos: 104_000,
  untilToday: false,
  periods: [
    {
      statementId: "statement-1-6",
      label: "1–6 dic",
      kind: "short",
      classCount: 6,
      periodStart: "2026-12-01",
      periodEnd: "2026-12-07",
      amountCentavos: 39_000,
      standing: "paid",
      paidOn: "2026-12-07",
    },
    {
      statementId: "statement-7-13",
      label: "Semana 7–13 dic",
      kind: "week",
      classCount: 10,
      periodStart: "2026-12-07",
      periodEnd: "2026-12-14",
      amountCentavos: 65_000,
      standing: "in_review",
      paidOn: null,
    },
    {
      statementId: "statement-14-20",
      label: "Semana 14–20 dic",
      kind: "week",
      classCount: 6,
      periodStart: "2026-12-14",
      periodEnd: "2026-12-21",
      amountCentavos: 39_000,
      standing: "running",
      paidOn: null,
    },
  ],
  concepts: null,
  evaluations: null,
};

export const danielaMonths = [
  {
    month: "2026-11",
    totalCentavos: 195_000,
    paidCentavos: 195_000,
    lastPaidOn: "2026-12-01",
    baseCentavos: null,
    bonusesCentavos: null,
    statementId: null,
    paidByMonth: false,
  },
  {
    month: "2026-10",
    totalCentavos: 234_000,
    paidCentavos: 234_000,
    lastPaidOn: "2026-11-02",
    baseCentavos: null,
    bonusesCentavos: null,
    statementId: null,
    paidByMonth: false,
  },
  {
    month: "2026-09",
    totalCentavos: 221_000,
    paidCentavos: 221_000,
    lastPaidOn: "2026-10-01",
    baseCentavos: null,
    bonusesCentavos: null,
    statementId: null,
    paidByMonth: false,
  },
];

/** E-M10q: her November, one monthly payment. */
export const danielaNovember = {
  month: "2026-11",
  totalCentavos: 195_000,
  paidCentavos: 195_000,
  pendingCentavos: 0,
  untilToday: false,
  periods: [
    {
      statementId: "statement-november",
      label: "Noviembre",
      kind: "month",
      classCount: 30,
      periodStart: "2026-11-01",
      periodEnd: "2026-12-01",
      amountCentavos: 195_000,
      standing: "paid",
      paidOn: "2026-12-01",
    },
  ],
  concepts: null,
  evaluations: null,
};

/** E-M10c: Paula, the Coordinator, before her bonus is decided. */
export const paulaDecember = {
  month: "2026-12",
  totalCentavos: 378_000,
  paidCentavos: 0,
  pendingCentavos: 378_000,
  untilToday: true,
  periods: [
    {
      statementId: "statement-paula-december",
      label: "Diciembre",
      kind: "month",
      classCount: 0,
      periodStart: "2026-12-01",
      periodEnd: "2027-01-01",
      amountCentavos: 378_000,
      standing: "running",
      paidOn: null,
    },
  ],
  concepts: [
    { kind: "base", amountCentavos: 350_000, detail: null, decidedOn: null },
    {
      kind: "new_clients",
      amountCentavos: 28_000,
      detail: "4 × Bs 50 · 1 × Bs 80",
      decidedOn: null,
    },
    { kind: "renewal_bonus", amountCentavos: null, detail: null, decidedOn: "2027-01-08" },
  ],
  evaluations: null,
};

export const paulaMonths = [
  {
    month: "2026-11",
    totalCentavos: 398_000,
    paidCentavos: 398_000,
    lastPaidOn: "2026-12-08",
    baseCentavos: 350_000,
    bonusesCentavos: 48_000,
    statementId: "statement-paula-november",
    paidByMonth: false,
  },
  {
    month: "2026-10",
    totalCentavos: 350_000,
    paidCentavos: 350_000,
    lastPaidOn: "2026-11-09",
    baseCentavos: 350_000,
    bonusesCentavos: 0,
    statementId: "statement-paula-october",
    paidByMonth: false,
  },
];

/** E-M10n: Gabriela, the Nutritionist, paid per Evaluation. */
export const gabrielaDecember = {
  month: "2026-12",
  totalCentavos: 45_000,
  paidCentavos: 35_000,
  pendingCentavos: 10_000,
  untilToday: false,
  periods: [],
  concepts: null,
  evaluations: { paidCount: 7, paidCentavos: 35_000, pendingCount: 2, pendingCentavos: 10_000 },
};

export const gabrielaMonths = [
  {
    month: "2026-11",
    totalCentavos: 70_000,
    paidCentavos: 70_000,
    lastPaidOn: "2026-12-03",
    baseCentavos: null,
    bonusesCentavos: null,
    statementId: null,
    paidByMonth: true,
  },
];

/** Her November, paid as a month before per-evaluation pay started. */
export const gabrielaNovember = {
  month: "2026-11",
  totalCentavos: 70_000,
  paidCentavos: 70_000,
  pendingCentavos: 0,
  untilToday: false,
  periods: [
    {
      statementId: "statement-gabriela-november",
      label: "Noviembre",
      kind: "month",
      classCount: 0,
      periodStart: "2026-11-01",
      periodEnd: "2026-12-01",
      amountCentavos: 70_000,
      standing: "paid",
      paidOn: "2026-12-03",
    },
  ],
  concepts: null,
  evaluations: { paidCount: 14, paidCentavos: 70_000, pendingCount: 0, pendingCentavos: 0 },
};

/** One statement per Evaluation, as Mis pagos lists them. */
export const evaluationStatements = (paid: number[], pending: number[]) =>
  [...paid.map((cents) => ["approved", cents]), ...pending.map((cents) => ["draft", cents])].map(
    ([state, cents], index) => ({
      id: `statement-evaluation-${index}`,
      evaluationId: `evaluation-${index}`,
      periodStart: "2026-12-10",
      periodEnd: "2026-12-11",
      state,
      totalCentavos: cents,
      salaryPaymentId: null,
      lines: [{ kind: "evaluation", detail: "jue 10 dic · Carla Rivas", amountCentavos: cents }],
    }),
  );

const gabrielaStatements = evaluationStatements(Array(7).fill(5_000), Array(2).fill(5_000));

type Answer = () => Response | Promise<Response>;

/** Her months by «YYYY-MM», and her earlier months; any other path is a 404. */
export function earningsFetcher(
  months: Record<string, Answer>,
  earlier: Answer,
  statements: Answer = () => jsonResponse(gabrielaStatements),
) {
  return jest.fn((input: RequestInfo | URL) => {
    const url = new URL(String(input), "https://api.test");
    if (url.pathname === "/api/v1/staff-members/current/earnings/months") {
      return Promise.resolve(earlier());
    }
    if (url.pathname === "/api/v1/staff-members/current/pay-statements") {
      return Promise.resolve(statements());
    }
    const month = url.searchParams.get("month") ?? "";
    const answer = months[month];
    if (url.pathname === "/api/v1/staff-members/current/earnings" && answer !== undefined) {
      return Promise.resolve(answer());
    }
    return Promise.resolve(jsonResponse({ code: "not_found", status: 404 }, 404));
  }) as unknown as jest.Mock & typeof globalThis.fetch;
}

function MyPayStub() {
  return <Text variant="cuerpo">Mis pagos</Text>;
}

function PayStatementStub() {
  const params = useRoute().params as { statementId: string };
  return (
    <Text testID="pay-statement-stub" variant="cuerpo">
      {params.statementId}
    </Text>
  );
}

const Stack = createNativeStackNavigator();

// Jest has no native metrics.
const windowMetrics = initialWindowMetrics ?? {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

/** Opens «Lo que ganaste» over Mis pagos, as its entry row does. */
export function renderMonthEarnings(fetcher: typeof globalThis.fetch, month?: string) {
  return render(
    <SafeAreaProvider initialMetrics={windowMetrics}>
      <MobileQueryProvider>
        <StaffFetcherContext.Provider value={fetcher}>
          <NavigationContainer
            initialState={{
              routes: [
                { name: "MyPay" },
                { name: "MonthEarnings", params: month === undefined ? undefined : { month } },
              ],
            }}
          >
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen component={MyPayStub} name="MyPay" />
              <Stack.Screen component={MonthEarningsScreen} name="MonthEarnings" />
              <Stack.Screen component={PayStatementStub} name="PayStatement" />
            </Stack.Navigator>
          </NavigationContainer>
        </StaffFetcherContext.Provider>
      </MobileQueryProvider>
    </SafeAreaProvider>,
  );
}
