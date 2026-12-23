import { render, screen } from "@testing-library/react";
import { expectLoadingArea } from "../../test/loading-area";
import { PagePendingState } from "./page-pending-state";
import { LoadingNotice } from "./query-failure";

// WEB-045, follow-up 345: every area that loads shows the rows it becomes.
describe("the loading area (WEB-045)", () => {
  it("draws an in-page read as rows, named with the page's label", () => {
    render(<LoadingNotice>Cargando el horario…</LoadingNotice>);

    expectLoadingArea("Cargando el horario…");
  });

  it("waits 400 ms before an in-page read's rows fade in", () => {
    render(<LoadingNotice>Cargando el horario…</LoadingNotice>);

    expect(
      screen.getByRole("status").querySelector("[data-slot=loading-rows]"),
    ).toHaveClass("carga-demora");
  });

  it("does not add its own wait to the router's page switch, which already waits 400 ms", () => {
    render(<PagePendingState />);

    const status = expectLoadingArea("Cargando la página");
    expect(status.querySelector("[data-slot=loading-rows]")).not.toHaveClass(
      "carga-demora",
    );
  });

  it("shows one loading area when two load at once, then the next one's", () => {
    const { rerender } = render(
      <>
        <LoadingNotice>Cargando el ingreso devengado…</LoadingNotice>
        <LoadingNotice>Cargando el reporte…</LoadingNotice>
      </>,
    );

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expectLoadingArea("Cargando el ingreso devengado…");

    rerender(
      <>
        {null}
        <LoadingNotice>Cargando el reporte…</LoadingNotice>
      </>,
    );
    expectLoadingArea("Cargando el reporte…");
  });
});
