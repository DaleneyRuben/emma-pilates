import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../../test/msw";
import { payrollStaffHandler } from "../../../test/payroll-fixtures";
import { renderAdmin } from "../../../test/render-admin";
import { signedInHandlers } from "../../../test/session-handlers";
import { imageFile } from "../../../test/image-stubs";
import {
  uploadedAssetId,
  uploadHandlers,
  type UploadSeen,
} from "../../../test/upload-fixtures";

const emmaId = "5f000000-0000-5000-8000-000000000002";
const statement = {
  id: "statement-1",
  staffMemberId: emmaId,
  staffMemberName: "Emma Vargas",
  month: "2026-09-01",
  periodStart: "2026-09-01",
  periodEnd: "2026-10-01",
  approvableOn: "2026-10-01",
  state: "draft",
  totalCentavos: 29_700,
  salaryPaymentId: null,
  lines: [
    {
      kind: "class",
      detail: "lun 7 sep · 10:45 · Centro · Reformer · 1 alumna",
      amountCentavos: 29_700,
    },
  ],
};
const statementsPath = "/api/v1/administrator/pay-statements";
const qrPath = `/api/v1/administrator/staff-members/${emmaId}/payout-qr`;

// FIX-072, follow-up 276: «Aprobar pago» shows the person's payout QR, or
// why there is none. Finding 112: approving waits for the transfer's photo.
describe("payout QR in Sueldos' «Aprobar pago»", () => {
  useMockServer();
  const seen: UploadSeen = { polls: 0 };
  beforeEach(() => {
    seen.polls = 0;
    server.use(...signedInHandlers(), payrollStaffHandler());
  });

  it("shows her QR and approves only with the transfer's photo", async () => {
    let approved = false;
    const bodies: unknown[] = [];
    server.use(
      ...uploadHandlers(seen),
      http.get(apiUrl(statementsPath), () =>
        jsonResponse([
          approved ? { ...statement, state: "approved" } : statement,
        ]),
      ),
      http.post(
        apiUrl(`${statementsPath}/statement-1/approve`),
        async ({ request }) => {
          bodies.push(await request.json());
          approved = true;
          return jsonResponse({
            ...statement,
            state: "approved",
            salaryPaymentId: "pay-1",
          });
        },
      ),
      http.get(apiUrl(qrPath), () =>
        jsonResponse({
          payoutQr: {
            id: "qr-emma",
            uploadedAt: "2026-11-20T15:00:00.000Z",
            problem: null,
            validUntil: "2026-11-20",
            standing: "valid",
            imageUrl: "/api/v1/administrator/payout-qrs/qr-emma/image",
          },
        }),
      ),
    );
    const { user } = renderAdmin(
      "/dinero/sueldos?month=2026-09&period=range&from=2026-09-01&to=2026-09-30",
    );

    await user.click(
      await screen.findByRole("button", { name: /^Aprobar Bs/ }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(
      await within(dialog).findByRole("img", {
        name: "QR de cobro de Emma Vargas",
      }),
    ).toBeInTheDocument();
    // Owner, 2026-11-28: a QR has no last valid day any more.
    expect(within(dialog).queryByText(/Vale hasta/)).not.toBeInTheDocument();
    const confirm = within(dialog).getByRole("button", {
      name: "Aprobar Bs 297",
    });
    expect(confirm).toBeDisabled();
    expect(
      within(dialog).getByText(
        "Sin comprobante no se puede aprobar el pago. JPG, PNG o WebP, hasta 10 MB.",
      ),
    ).toBeVisible();
    await user.upload(
      within(dialog).getByLabelText("Archivo del comprobante"),
      imageFile("transferencia.png"),
    );
    await within(dialog).findByText("Comprobante adjunto");
    expect(confirm).toBeEnabled();

    await user.click(
      within(dialog).getByRole("button", { name: "Aprobar Bs 297" }),
    );
    await waitFor(() => expect(approved).toBe(true));
    expect(bodies).toEqual([
      {
        receiptImageAssetId: uploadedAssetId,
        expectedTotalCentavos: expect.any(Number),
      },
    ]);
    expect(
      await screen.findByText(
        "Aprobamos Bs 297 a Emma Vargas con su comprobante. Quedó en Pagados y Emma lo verá en su app.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Subir comprobante" }),
    ).not.toBeInTheDocument();
  });

  it("says a problem was reported instead of showing her QR", async () => {
    server.use(
      http.get(apiUrl(statementsPath), () => jsonResponse([statement])),
      http.get(apiUrl(qrPath), () =>
        jsonResponse({
          payoutQr: {
            id: "qr-emma",
            uploadedAt: "2026-11-20T15:00:00.000Z",
            problem: { reportedAt: "2026-11-28T15:00:00.000Z", reason: null },
            validUntil: "2026-11-20",
            standing: "expired",
            imageUrl: null,
          },
        }),
      ),
    );
    const { user } = renderAdmin(
      "/dinero/sueldos?month=2026-09&period=range&from=2026-09-01&to=2026-09-30",
    );

    await user.click(
      await screen.findByRole("button", { name: /^Aprobar Bs/ }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(
      await within(dialog).findByText(
        "Le avisaste que su QR tiene un problema.",
      ),
    ).toBeVisible();
    expect(within(dialog).queryByRole("img")).not.toBeInTheDocument();
  });
});
