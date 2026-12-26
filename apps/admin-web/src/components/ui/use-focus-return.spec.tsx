import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { SidePanel } from "../panel/side-panel";
import { ConfirmDialog } from "./confirm-dialog";

function Page() {
  const [open, setOpen] = useState<"panel" | "ask" | null>(null);
  const change = (next: boolean) => {
    if (!next) setOpen(null);
  };
  return (
    <>
      <button onClick={() => setOpen("panel")}>Nueva clase</button>
      <button onClick={() => setOpen("ask")}>Eliminar</button>
      <SidePanel
        open={open === "panel"}
        onOpenChange={change}
        title="Nueva clase"
      >
        <input aria-label="Día" />
      </SidePanel>
      <ConfirmDialog
        open={open === "ask"}
        onOpenChange={change}
        title="¿Eliminar?"
        confirmLabel="Eliminar"
        onConfirm={() => undefined}
      >
        No se puede deshacer.
      </ConfirmDialog>
    </>
  );
}

describe("closing a window opened from the page (6-11)", () => {
  it.each(["Nueva clase", "Eliminar"])(
    "gives the keyboard back to «%s»",
    async (name) => {
      const user = userEvent.setup();
      render(<Page />);
      const opener = screen.getByRole("button", { name });
      await user.click(opener);
      await user.click(await screen.findByRole("button", { name: "Cerrar" }));
      expect(opener).toHaveFocus();
    },
  );
});
