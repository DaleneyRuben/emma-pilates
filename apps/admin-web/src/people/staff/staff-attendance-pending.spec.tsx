import type { StaffMemberDto } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { apiUrl, server, useMockServer } from "../../test/msw";
import {
  allBranchesHandler,
  emma,
  payPeriodHandler,
  referralCodeHandler,
} from "../../test/people-fixtures";
import {
  list,
  memberPath,
  openMember,
  record,
  sent,
} from "../../test/staff-panel-support";
import { signedInHandlers } from "../../test/session-handlers";

const daniela: StaffMemberDto = {
  ...emma,
  id: "5a000000-0000-5000-8000-000000000091",
  name: "Daniela Ortiz",
};

// 18:00 in La Paz.
const matPilates = {
  classTypeName: "Mat Pilates",
  startsAt: "2026-11-20T22:00:00.000Z",
  moreClasses: 0,
};

const refusal = (pendingAttendance?: unknown) =>
  HttpResponse.json(
    {
      type: "about:blank",
      title: "Conflict",
      status: 409,
      code: "trainer_attendance_pending",
      ...(pendingAttendance === undefined ? {} : { pendingAttendance }),
    },
    { status: 409 },
  );

const refuse = (member: StaffMemberDto, pendingAttendance?: unknown) =>
  server.use(
    list(member),
    http.post(
      apiUrl(`${memberPath(member.id)}/deactivation`),
      record(() => refusal(pendingAttendance)),
    ),
    http.put(
      apiUrl(`${memberPath(member.id)}/role`),
      record(() => refusal(pendingAttendance)),
    ),
  );

const deactivate = async () => {
  const opened = await openMember("Daniela Ortiz");
  await opened.user.click(
    within(opened.panel).getByRole("button", { name: "Desactivar cuenta" }),
  );
  await opened.user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Desactivar",
    }),
  );
  return opened;
};

const makeAssistant = async () => {
  const opened = await openMember("Daniela Ortiz");
  await opened.user.click(
    within(opened.panel).getByRole("radio", { name: "Asistente" }),
  );
  await opened.user.click(
    within(opened.panel).getByRole("button", { name: "Guardar cambios" }),
  );
  return opened;
};

// V03-05: once she is out of the Role nobody can save that Attendance, so
// the web says which class is missing and who can save it.
describe("a Trainer with a class whose Attendance is not saved", () => {
  useMockServer();
  beforeEach(() => {
    sent.length = 0;
    server.use(
      ...signedInHandlers(),
      allBranchesHandler(),
      referralCodeHandler(),
      payPeriodHandler(),
    );
  });

  it("is not deactivated: the panel names the class and who saves it", async () => {
    refuse(daniela, matPilates);
    const { panel } = await deactivate();

    expect(
      await within(panel).findByText(
        "Falta guardar la asistencia de Mat Pilates, vie 20 nov, 18:00. La guarda Daniela, o tú en la app Emma Pilates Staff: Perfil, «Ver la app como…».",
      ),
    ).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("keeps her Role with the same reason", async () => {
    refuse(daniela, matPilates);
    const { panel } = await makeAssistant();

    expect(
      await within(panel).findByText(
        "Falta guardar la asistencia de Mat Pilates, vie 20 nov, 18:00. La guarda Daniela, o tú en la app Emma Pilates Staff: Perfil, «Ver la app como…».",
      ),
    ).toBeVisible();
    expect(sent.map(({ path }) => path)).toEqual([
      `${memberPath(daniela.id)}/role`,
    ]);
  });

  it.each([
    [1, "y 1 clase más"],
    [2, "y 2 clases más"],
  ])("names the oldest and counts the other %i", async (moreClasses, words) => {
    refuse(daniela, { ...matPilates, moreClasses });
    const { panel } = await deactivate();

    expect(
      await within(panel).findByText(
        `Falta guardar la asistencia de Mat Pilates, vie 20 nov, 18:00, ${words}. La guarda Daniela, o tú en la app Emma Pilates Staff: Perfil, «Ver la app como…».`,
      ),
    ).toBeVisible();
  });

  it("asks for her activation first when she never opened her account", async () => {
    refuse({ ...daniela, status: "pending" }, matPilates);
    const { panel } = await makeAssistant();

    expect(
      await within(panel).findByText(
        "Falta guardar la asistencia de Mat Pilates, vie 20 nov, 18:00. Primero Daniela tiene que activar su cuenta.",
      ),
    ).toBeVisible();
  });

  it("still says what is missing when the answer does not name the class", async () => {
    refuse(daniela);
    const { panel } = await deactivate();

    expect(
      await within(panel).findByText(
        "Falta guardar la asistencia de una de sus clases. La guarda Daniela, o tú en la app Emma Pilates Staff: Perfil, «Ver la app como…».",
      ),
    ).toBeVisible();
  });
});
