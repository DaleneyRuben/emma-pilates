import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../../test/msw";
import {
  emmaSeptember,
  payrollStaffHandler,
  salaryPage,
  salaryPaymentsPath,
} from "../../../test/payroll-fixtures";
import { camila, emma } from "../../../test/people-fixtures";
import { renderAdmin } from "../../../test/render-admin";
import { signedInHandlers } from "../../../test/session-handlers";

const qrPath = (staffMemberId: string) =>
  `/api/v1/administrator/staff-members/${staffMemberId}/payout-qr`;
const emmaQrImage = "/api/v1/administrator/payout-qrs/qr-emma/image";
const reportedAt = "2026-11-28T15:00:00.000Z";
const emmaQr = (reason: string | null) => ({
  id: "qr-emma",
  uploadedAt: "2026-11-20T15:00:00.000Z",
  problem: reason === null ? null : { reportedAt, reason },
  validUntil: "2026-11-20",
  standing: "valid",
  imageUrl: emmaQrImage,
});

// FIX-072, follow-up 276: Pagados › Registrar pago shows the person's payout
// QR as soon as she is chosen, or why there is none to pay to.
describe("payout QR in AW12's Registrar pago", () => {
  useMockServer();
  beforeEach(() => {
    server.use(
      ...signedInHandlers(),
      payrollStaffHandler(),
      http.get(apiUrl(salaryPaymentsPath), () =>
        jsonResponse(salaryPage([emmaSeptember])),
      ),
    );
    // After the signed-in defaults, so these answers win.
    server.use(
      http.get(apiUrl(qrPath(emma.id)), () =>
        jsonResponse({
          payoutQr: emmaQr(null),
        }),
      ),
      http.get(apiUrl(qrPath(camila.id)), () =>
        jsonResponse({ payoutQr: null }),
      ),
    );
  });

  it("shows the chosen person's QR, and the notice for someone without one", async () => {
    const { user } = renderAdmin("/dinero/sueldos/pagados");
    await screen.findByRole("cell", { name: /Emma Vargas/ });
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));
    const panel = await screen.findByRole("dialog", { name: "Registrar pago" });
    expect(
      within(panel).queryByText("Sin QR de cobro."),
    ).not.toBeInTheDocument();

    await user.selectOptions(within(panel).getByLabelText("Persona"), emma.id);
    expect(
      await within(panel).findByRole("img", {
        name: "QR de cobro de Emma Vargas",
      }),
    ).toHaveAttribute("src", `${emmaQrImage}?variant=readable`);

    await user.selectOptions(
      within(panel).getByLabelText("Persona"),
      camila.id,
    );
    expect(await within(panel).findByText("Sin QR de cobro.")).toBeVisible();
    expect(
      within(panel).getByText(
        "Camila todavía no subió su QR de cobro. Pídele que lo suba en la app, en Perfil › Mi QR de cobro.",
      ),
    ).toBeVisible();
  });

  // Owner, 2026-11-28 (RW-sueldos-qr-avisar): Administration reports a QR
  // that does not pay, with an optional reason; the QR then stops showing.
  it("reports a problem with Emma's QR and stops showing it", async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(apiUrl(`${qrPath(emma.id)}/problem`), async ({ request }) => {
        sent.push(await request.json());
        return jsonResponse({
          payoutQr: {
            ...emmaQr(null),
            problem: { reportedAt, reason: "No se puede leer" },
            standing: "expired",
            imageUrl: null,
          },
        });
      }),
    );
    const { user } = renderAdmin("/dinero/sueldos/pagados");
    await screen.findByRole("cell", { name: /Emma Vargas/ });
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));
    const panel = await screen.findByRole("dialog", { name: "Registrar pago" });
    await user.selectOptions(within(panel).getByLabelText("Persona"), emma.id);
    await within(panel).findByRole("img", {
      name: "QR de cobro de Emma Vargas",
    });

    await user.click(
      within(panel).getByRole("button", {
        name: "Avisar que el QR tiene un problema",
      }),
    );
    expect(
      within(panel).getByText("Avisar a Emma que su QR tiene un problema"),
    ).toBeVisible();
    const reason = within(panel).getByLabelText(/¿Qué problema tiene\?/);
    await user.type(reason, "No se puede leer");
    expect(within(panel).getByText("16 / 140")).toBeVisible();
    expect(
      within(panel).getByText(
        "Le llega una notificación y lo ve en Mi QR de cobro. Hasta que suba uno nuevo, no mostramos este QR.",
      ),
    ).toBeVisible();
    await user.click(
      within(panel).getByRole("button", { name: "Avisar a Emma" }),
    );

    expect(
      await within(panel).findByText(
        "Le avisaste que su QR tiene un problema.",
      ),
    ).toBeVisible();
    expect(sent).toEqual([{ reason: "No se puede leer" }]);
    expect(
      within(panel).queryByRole("img", { name: "QR de cobro de Emma Vargas" }),
    ).not.toBeInTheDocument();
  });

  it("closes the report with its × and sends nothing", async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(apiUrl(`${qrPath(emma.id)}/problem`), async ({ request }) => {
        sent.push(await request.json());
        return jsonResponse({ payoutQr: emmaQr(null) });
      }),
    );
    const { user } = renderAdmin("/dinero/sueldos/pagados");
    await screen.findByRole("cell", { name: /Emma Vargas/ });
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));
    const panel = await screen.findByRole("dialog", { name: "Registrar pago" });
    await user.selectOptions(within(panel).getByLabelText("Persona"), emma.id);
    await user.click(
      await within(panel).findByRole("button", {
        name: "Avisar que el QR tiene un problema",
      }),
    );
    await user.click(
      within(panel).getByRole("button", { name: "Cerrar el aviso" }),
    );

    expect(
      within(panel).queryByText("Avisar a Emma que su QR tiene un problema"),
    ).not.toBeInTheDocument();
    expect(sent).toEqual([]);
  });
});
