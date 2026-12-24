import { act, screen, within } from "@testing-library/react";
import { http } from "msw";
import { classPanelName } from "../../test/class-panel";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  allBranchesHandler,
  emma,
  staffMembersPath,
  staffPage,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { roster, rosterPath } from "../../test/roster-fixtures";
import {
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
} from "../../test/schedule-fixtures";
import { signedInHandlers } from "../../test/session-handlers";
import { useWindowWidth } from "../../test/viewport";

// 3-A12-03: what was typed survives turning a tablet or resizing the window.
describe("An open panel when the window changes its width", () => {
  useMockServer();
  const setWidth = useWindowWidth(1366);
  beforeEach(() => server.use(...signedInHandlers()));

  it("keeps a new Staff Member's name", async () => {
    server.use(
      allBranchesHandler(),
      http.get(apiUrl(staffMembersPath), () => jsonResponse(staffPage([emma]))),
    );
    const { user } = renderAdmin("/estudio/personal");
    await user.click(
      await screen.findByRole("button", { name: "Nuevo miembro" }),
    );
    const column = await screen.findByRole("region", { name: "Nuevo miembro" });
    await user.type(within(column).getByLabelText("Nombre"), "Mario");

    act(() => setWidth(1200));
    const over = screen.getByRole("dialog", { name: "Nuevo miembro" });
    expect(within(over).getByLabelText("Nombre")).toHaveValue("Mario");
  });

  it("keeps the booking being made in a class", async () => {
    server.use(...sessionFormHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse([mondayReformer])),
      http.get(apiUrl(rosterPath(mondayReformer.id)), () =>
        jsonResponse(roster(mondayReformer.id, ["Ana Quiroga"])),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(
      await screen.findByRole("button", { name: /Reformer Pilates, 07:00/ }),
    );
    const detail = await screen.findByRole("region", { name: classPanelName });
    const name = "Reservar a una clienta";
    await user.click(await within(detail).findByRole("button", { name }));
    const column = await screen.findByRole("region", { name });
    await user.type(within(column).getByRole("searchbox"), "M");

    act(() => setWidth(1300));
    const over = screen.getByRole("dialog", { name });
    expect(within(over).getByRole("searchbox")).toHaveValue("M");
    act(() => setWidth(1366));
    const again = screen.getByRole("region", { name });
    expect(within(again).getByRole("searchbox")).toHaveValue("M");
  });
});
