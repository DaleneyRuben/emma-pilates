import { render, screen } from "@testing-library/react";
import { NeutralNotice } from "./neutral-notice";

// Follow-up 337i (Option A): a blocked state's reason is the boards' «aviso»,
// a white box with a fine rose line, an 18 px glyph before the words.
describe("NeutralNotice", () => {
  it("draws the white aviso with its glyph before the words", () => {
    render(
      <NeutralNotice icon="info">No se puede cerrar todavía.</NeutralNotice>,
    );

    const notice = screen.getByRole("status");
    expect(notice).toHaveTextContent("No se puede cerrar todavía.");
    expect(notice).toHaveClass(
      "bg-superficie",
      "text-texto",
      "rounded-control",
    );
    expect(notice.className).not.toMatch(/bg-aviso/);
    const glyph = notice.querySelector("svg");
    expect(glyph).toHaveAttribute("aria-hidden", "true");
    expect(glyph).toHaveAttribute("width", "18");
  });

  it("can lead with the clock for a date to wait for", () => {
    render(
      <NeutralNotice icon="clock">
        Se aprueba desde el 8 de diciembre.
      </NeutralNotice>,
    );

    expect(screen.getByRole("status")).toHaveAttribute("data-icon", "clock");
  });
});
