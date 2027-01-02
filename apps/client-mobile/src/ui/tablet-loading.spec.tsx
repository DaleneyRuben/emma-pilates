import { render, within } from "@testing-library/react-native";
import { WideScreens } from "@pilates/mobile-core";
import type { ReactElement } from "react";
import { Dimensions } from "react-native";

import { EvaluationLoading } from "../evaluations/evaluation-loading";
import { HomeLoading } from "../home/home-loading";
import { MyInvoicesLoading } from "../invoices/invoices-loading";
import { PlanDetailLoading } from "../plans/plans-loading";
import {
  CloseAccountLoading,
  EditProfileLoading,
  ProfileLoading,
} from "../profile/profile-loading";
import { FreezePlanLoading } from "../subscription/subscription-loading";

const tablet = { fontScale: 1, height: 834, scale: 2, width: 1194 };

const renderWide = (element: ReactElement) => render(<WideScreens>{element}</WideScreens>);

// UI audit, CLI-004: on a tablet a screen loads in the columns it then shows.
describe("loading shapes on a tablet", () => {
  beforeEach(() => {
    jest.spyOn(Dimensions, "get").mockReturnValue(tablet);
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["C02i Inicio", <HomeLoading key="home" />, "skeleton-main-card", "skeleton-button"],
    [
      "C09a Detalle del plan",
      <PlanDetailLoading key="plan" />,
      "plan-loading-include",
      "skeleton-button",
    ],
    [
      "C13a Evaluación",
      <EvaluationLoading key="evaluation" />,
      "skeleton-disc-row",
      "evaluation-loading-slots",
    ],
    ["C18a Perfil", <ProfileLoading key="profile" />, "skeleton-disc-row", "skeleton-list"],
    [
      "C24a Cerrar mi cuenta",
      <CloseAccountLoading key="close" />,
      "skeleton-disc-row",
      "skeleton-field",
    ],
  ])("%s: two columns", async (_name, element, left, right) => {
    const screen = await renderWide(element);

    const inLeft = within(screen.getByTestId("tablet-columns-left"));
    const inRight = within(screen.getByTestId("tablet-columns-right"));
    expect(inLeft.getAllByTestId(left).length).toBeGreaterThan(0);
    expect(inRight.getAllByTestId(right).length).toBeGreaterThan(0);
  });

  it.each([
    ["C12o Pausar plan", <FreezePlanLoading key="freeze" />],
    ["C22a Editar perfil", <EditProfileLoading key="edit" />],
  ])("%s: the form's centred column", async (_name, element) => {
    const screen = await renderWide(element);

    expect(screen.getByTestId("tablet-column")).toHaveStyle({ maxWidth: 560 });
  });

  it("C17a Mis facturas: in the list's panel", async () => {
    const screen = await renderWide(<MyInvoicesLoading />);

    const list = within(screen.getByTestId("split-panels-list"));
    expect(list.getAllByTestId("skeleton-row")).toHaveLength(3);
    // R01: where the title starts.
    expect(screen.getByTestId("invoices-loading-panel")).toHaveStyle({ paddingLeft: 32 });
  });
});
