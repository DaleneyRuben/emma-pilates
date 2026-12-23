import type { PlanEndingDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { server, useMockServer } from "../../test/msw";
import { lucia, plansEndingList } from "../../test/plans-ending-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { endWithin30Days } from "./plans-ending-copy";

const gabriela: PlanEndingDto = {
  ...lucia,
  clientId: "c1000000-0000-5000-8000-000000000042",
  name: "Gabriela Rojas",
  planEndsOn: "2026-12-01",
  classesLeft: 3,
  discountUntil: "2026-12-09",
};
const sofia: PlanEndingDto = {
  ...lucia,
  clientId: "c1000000-0000-5000-8000-000000000043",
  name: "Sofía Guzmán",
  planEndsOn: "2026-12-10",
  classesLeft: 1,
  group: "within_15_days",
};

const openList = async () => {
  const { user } = renderAdmin("/clientas/para-contactar");
  await user.click(await screen.findByRole("button", { name: /^Por vencer/ }));
};

describe("«Por vencer» in Para contactar", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it("groups who needs a plan, with the classes left and the discount's last day", async () => {
    server.use(plansEndingList([lucia, gabriela, sofia]));
    await openList();

    expect(
      await screen.findByRole("button", { name: "Por vencer · 3" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByText("No salen quienes ya pagaron su próximo plan."),
    ).toBeVisible();
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["En 7 días, o con 2 clases o menos", "En 15 días"]);
    expect(
      screen.getByText("Vence el lun 30 nov · le quedan 2 clases"),
    ).toBeVisible();
    expect(
      screen.getByText("Vence el jue 10 dic · le queda 1 clase"),
    ).toBeVisible();
    const row = screen.getByText("Gabriela Rojas").closest("tr") as HTMLElement;
    expect(
      within(row).getByText(
        "Mantiene su 15 % si el próximo empieza hasta el mié 9 dic",
      ),
    ).toBeVisible();
    expect(
      decodeURIComponent(
        within(row)
          .getByRole("link", { name: "WhatsApp" })
          .getAttribute("href") as string,
      ),
    ).toContain("Tu plan vence el mar 1 dic. ¿Te ayudo a renovarlo?");
    expect(
      within(row).getByRole("button", { name: "Anotar contacto" }),
    ).toBeVisible();
  });

  it("says when nobody needs a plan", async () => {
    await openList();
    expect(await screen.findByText("Ningún plan por vencer.")).toBeVisible();
  });

  it("counts in the subtitle only the plans that end in 30 days", () => {
    const later = { ...sofia, planEndsOn: "2027-02-10" };
    expect(endWithin30Days([lucia, later], "2026-11-27")).toBe(
      "1 plan termina en 30 días",
    );
    expect(endWithin30Days([lucia, gabriela], "2026-11-27")).toBe(
      "2 planes terminan en 30 días",
    );
  });
});
