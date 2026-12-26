import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Popover } from "radix-ui";
import { useWindowWidth } from "../../test/viewport";
import { PageWithPanel } from "./page-with-panel";

const onClose = jest.fn();

const page = (key = "one") => (
  <PageWithPanel
    panel={{
      key,
      title: "Editar",
      content: (
        <>
          <label>
            Nombre
            <input />
          </label>
          <p>Ayuda</p>
          <Popover.Root>
            <Popover.Trigger>País</Popover.Trigger>
            <Popover.Portal>
              <Popover.Content onOpenAutoFocus={(e) => e.preventDefault()}>
                <button type="button">Perú</button>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </>
      ),
    }}
    width={420}
    opener={null}
    onClose={onClose}
  >
    <p>La lista</p>
  </PageWithPanel>
);

// 3-A12-03: turning a tablet or resizing the window moves the panel between
// beside the list and over it; what was typed goes with it.
describe("PageWithPanel across widths", () => {
  const setWidth = useWindowWidth(1366);
  beforeEach(() => onClose.mockClear());

  it("keeps what was typed when the panel moves over the page and back", async () => {
    const user = userEvent.setup();
    render(page());
    await user.type(screen.getByLabelText("Nombre"), "Ana");

    act(() => setWidth(1200));
    expect(screen.getByRole("dialog", { name: "Editar" })).toContainElement(
      screen.getByLabelText("Nombre"),
    );
    expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");

    act(() => setWidth(1366));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("region", { name: "Editar" })).toContainElement(
      screen.getByLabelText("Nombre"),
    );
    expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
  });

  it("stays open over the page while its own content is used", async () => {
    const user = userEvent.setup();
    render(page());
    act(() => setWidth(1200));

    await user.click(screen.getByText("Ayuda"));
    await user.type(screen.getByLabelText("Nombre"), "Eva");
    await user.click(screen.getByText("País"));
    await user.click(await screen.findByText("Perú"));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Eva");
  });

  it("starts over for another record", async () => {
    const user = userEvent.setup();
    const { rerender } = render(page());
    await user.type(screen.getByLabelText("Nombre"), "Ana");

    rerender(page("two"));
    expect(screen.getByLabelText("Nombre")).toHaveValue("");
  });
});
