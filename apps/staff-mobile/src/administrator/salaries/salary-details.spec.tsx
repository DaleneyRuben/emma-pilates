import { cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { allRows, homeRoutes, staffPay, staffPayPath } from "./salaries-test-support";

jest.setTimeout(20_000);

const qrPath = "/api/v1/administrator/staff-members/member-statement-sofia/payout-qr";
const imageUrl = "/api/v1/administrator/payout-qrs/qr-1/image";
const qr = {
  id: "qr-1",
  uploadedAt: "2026-11-20T15:00:00.000Z",
  problem: null,
  validUntil: "2026-11-20",
  standing: "valid",
  imageUrl,
};
const jpeg = () =>
  new Response(new Uint8Array([255, 216, 255, 224]), {
    headers: { "Content-Type": "image/jpeg" },
    status: 200,
  });

function detailRoutes(reports: unknown[] = []) {
  let current: typeof qr = qr;
  return homeRoutes({
    [staffPayPath]: () => jsonResponse(staffPay(allRows)),
    [qrPath]: () => jsonResponse({ payoutQr: current }),
    [`${imageUrl}?variant=readable`]: jpeg,
    [`POST ${qrPath}/problem`]: (init) => {
      reports.push(JSON.parse(String(init?.body)));
      current = {
        ...qr,
        problem: { reportedAt: qr.uploadedAt, reason: "Borroso" },
        imageUrl: null,
      } as never;
      return jsonResponse({ payoutQr: current });
    },
  });
}

async function openSofia(routes: ReturnType<typeof homeRoutes>) {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  await fireEvent.press(
    await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
  );
  await screen.findByRole("header", { name: "Sofía Mercado" });
  return screen;
}

// Not drawn on E-D32: what her lines are, and her payout QR seen large.
describe("a salary's details", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists her Evaluations, the missed ones included", async () => {
    const screen = await openSofia(detailRoutes());

    await fireEvent.press(
      screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 no vino" }),
    );

    expect(await screen.findByRole("header", { name: "Evaluaciones" })).toBeOnTheScreen();
    const lines = within(screen.getByTestId("salary-lines"));
    expect(lines.getAllByText(/· Carla Rivas$/)).toHaveLength(8);
    expect(lines.getByText("jue 12 nov · Ana Paz · no vino")).toBeOnTheScreen();
    expect(lines.getAllByText("Bs 50")).toHaveLength(9);
  });

  it("shows her QR large and reports a problem with it", async () => {
    const reports: unknown[] = [];
    const screen = await openSofia(detailRoutes(reports));

    await fireEvent.press(screen.getByRole("button", { name: "QR de cobro, Ver" }));
    expect(await screen.findByLabelText("QR de cobro de Sofía Mercado")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Avisar un problema" }));
    await fireEvent.changeText(screen.getByTestId("salary-qr-problem-reason"), "Borroso");
    await fireEvent.press(screen.getByTestId("salary-qr-problem-confirm"));

    expect(
      await screen.findByText("Le avisamos a Sofía para que suba uno nuevo."),
    ).toBeOnTheScreen();
    expect(reports).toEqual([{ reason: "Borroso" }]);
    expect(await screen.findByText("Avisaste que tiene un problema: «Borroso»")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Avisar un problema" })).toBeNull();
  });
});
