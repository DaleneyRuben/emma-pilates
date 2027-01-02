import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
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
    jest.restoreAllMocks();
  });

  // Audit SD-01 (E-D35T, E-D36T): on a tablet Pagar sueldo stays as the list
  // column with «‹ Sueldos», and the lines or the QR open beside it, the chosen
  // row filled rosa profundo.
  it("opens her lines and her QR beside Pagar sueldo on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openSofia(detailRoutes());

    await fireEvent.press(screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" }));

    const list = () => within(screen.getByTestId("pay-salary-split-list"));
    const detail = () => within(screen.getByTestId("pay-salary-split-detail"));
    await waitFor(() =>
      expect(detail().getByRole("header", { name: "Evaluaciones" })).toBeOnTheScreen(),
    );
    expect(detail().getByTestId("salary-lines")).toBeOnTheScreen();
    expect(list().getByRole("header", { name: "Sofía Mercado" })).toBeOnTheScreen();
    expect(list().getByRole("button", { name: /Sueldos/ })).toBeOnTheScreen();
    expect(list().getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" })).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 16,
      // 344u: filled, the row keeps 16 pt inside.
      paddingHorizontal: 16,
    });
    expect(list().getByText("Evaluaciones")).toHaveStyle({ color: "#FFFDFA" });

    await fireEvent.press(list().getByRole("button", { name: "QR de cobro, Ver" }));
    expect(await detail().findByLabelText("QR de cobro de Sofía Mercado")).toBeOnTheScreen();
    expect(list().getByRole("button", { name: "QR de cobro, Ver" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(
      list().getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" }),
    ).not.toHaveStyle({ backgroundColor: "#93615D" });
  });

  it("lists her Evaluations, the missed ones included", async () => {
    const screen = await openSofia(detailRoutes());

    await fireEvent.press(screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" }));

    expect(await screen.findByRole("header", { name: "Evaluaciones" })).toBeOnTheScreen();
    const lines = within(screen.getByTestId("salary-lines"));
    expect(lines.getAllByText(/· Carla Rivas$/)).toHaveLength(8);
    expect(lines.getByText("jue 12 nov · Ana Paz · faltó")).toBeOnTheScreen();
    expect(lines.getAllByText("Bs 50")).toHaveLength(9);
  });

  // Audit 2-151: it kept loading for ever.
  it("offers to retry when the salary could not be read", async () => {
    let fail = false;
    const screen = await openSofia({
      ...detailRoutes(),
      [staffPayPath]: () =>
        fail
          ? jsonResponse({ code: "internal", status: 500 }, 500)
          : jsonResponse(staffPay(allRows)),
    });
    fail = true;
    await fireEvent.press(screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" }));

    expect(await screen.findByText("No pudimos cargar el sueldo.")).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByTestId("salary-lines")).toBeOnTheScreen();
  });

  // Audit 2-153: an empty white box said nothing.
  it("offers to retry when the QR's image does not load", async () => {
    let fail = true;
    const screen = await openSofia({
      ...detailRoutes(),
      [`${imageUrl}?variant=readable`]: () =>
        fail ? jsonResponse({ code: "internal", status: 500 }, 500) : jpeg(),
    });
    await fireEvent.press(screen.getByRole("button", { name: "QR de cobro, Ver" }));

    expect(await screen.findByText("No pudimos cargar el QR.")).toBeOnTheScreen();
    expect(screen.queryByTestId("salary-qr-save")).toBeNull();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByLabelText("QR de cobro de Sofía Mercado")).toBeOnTheScreen();
  });

  it("shows her QR large and reports a problem with it", async () => {
    const reports: unknown[] = [];
    const screen = await openSofia(detailRoutes(reports));

    await fireEvent.press(screen.getByRole("button", { name: "QR de cobro, Ver" }));
    expect(await screen.findByLabelText("QR de cobro de Sofía Mercado")).toBeOnTheScreen();
    // E-D36: no «Escanéalo…» line under the QR.
    expect(screen.queryByText(/Escanéalo/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Avisar un problema" }));
    // E-D36a: «¿Qué problema tiene?», «Problema (opcional)», «Avisar a Sofía», nothing else.
    expect(screen.getByText("¿Qué problema tiene?")).toBeOnTheScreen();
    expect(screen.getByLabelText("Problema (opcional)")).toBeOnTheScreen();
    expect(screen.queryByText(/Ej\.:/)).toBeNull();
    expect(screen.queryByText(/recibe un aviso/)).toBeNull();
    await fireEvent.changeText(screen.getByTestId("salary-qr-problem-reason"), "Borroso");
    await fireEvent.press(screen.getByTestId("salary-qr-problem-confirm"));

    // E-D36c: the note says it, no toast.
    expect(await screen.findByText("Avisaste que tiene un problema: «Borroso»")).toBeOnTheScreen();
    expect(reports).toEqual([{ reason: "Borroso" }]);
    expect(screen.queryByText(/Le avisamos/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Avisar un problema" })).toBeNull();
  });
});
