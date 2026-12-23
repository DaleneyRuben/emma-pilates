import { within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, problemResponse, server, useMockServer } from "../../test/msw";
import { allBranchesHandler, valentina } from "../../test/people-fixtures";
import { signedInHandlers } from "../../test/session-handlers";
import { list, memberPath, openMember } from "../../test/staff-panel-support";

const limited = (code: string, retryAfter: string) => () =>
  problemResponse(429, code, { headers: { "Retry-After": retryAfter } });

// FIX-038: the name and the phone are fields now.
const contactRow = (panel: HTMLElement, label: string) => {
  const row = within(panel)
    .getByLabelText(label)
    .closest('[data-slot="form-item"]');
  if (row === null) throw new Error(`no ${label} field`);
  return row;
};

const follows = (first: Element, second: Element) =>
  (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !==
  0;

// WEB-014 and follow-up 345: both limits are a clock notice right over the
// button that waits.
describe("AW24's pending panel limit placement", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers(), allBranchesHandler()));

  it.each([
    ["the recipient's", "email_throttled", "40", "Podrás reenviarlo en 0:40."],
    [
      "the Administrator's",
      "staff_email_throttled",
      "892",
      "Podrás enviarlo en 14:52.",
    ],
  ])(
    "draws %s limit before «Reenviar enlace»",
    async (_lane, code, retryAfter, wait) => {
      server.use(
        list(),
        http.post(
          apiUrl(`${memberPath(valentina.id)}/activation-link`),
          limited(code, retryAfter),
        ),
      );
      const { panel, user } = await openMember("Valentina Soria");

      await user.click(
        within(panel).getByRole("button", { name: "Reenviar enlace" }),
      );

      const notice = await within(panel).findByRole("status");
      expect(notice).toHaveTextContent(wait);
      expect(notice).toHaveAttribute("data-icon", "clock");
      const resend = within(panel).getByRole("button", {
        name: "Reenviar enlace",
      });
      expect(follows(contactRow(panel, "Nombre"), notice)).toBe(true);
      expect(follows(notice, resend)).toBe(true);
      expect(resend).toBeDisabled();
    },
  );

  it("draws the invitation between the name and the phone, with no email field", async () => {
    server.use(list());
    const { panel } = await openMember("Valentina Soria");

    const email = within(panel).getByText(valentina.email);
    expect(follows(contactRow(panel, "Nombre"), email)).toBe(true);
    expect(follows(email, contactRow(panel, "Celular"))).toBe(true);
    expect(within(panel).queryByLabelText("Correo electrónico")).toBeNull();
  });

  it("leaves the new address unsent with the × beside it", async () => {
    server.use(list());
    const { panel, user } = await openMember("Valentina Soria");
    await user.click(
      within(panel).getByRole("button", { name: "Cambiar correo" }),
    );
    expect(within(panel).getByLabelText("Nuevo correo")).toBeVisible();

    await user.click(
      within(panel).getByRole("button", { name: "Cerrar la edición" }),
    );

    expect(within(panel).queryByLabelText("Nuevo correo")).toBeNull();
    expect(
      within(panel).getByRole("button", { name: "Cambiar correo" }),
    ).toBeVisible();
  });
});
