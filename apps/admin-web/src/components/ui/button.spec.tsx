import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./button";

describe("Button busy state (follow-up 93)", () => {
  it("keeps its label for screen readers, says it is busy, and stays enabled", () => {
    render(<Button busy>Iniciar sesión</Button>);

    const button = screen.getByRole("button", { name: "Iniciar sesión" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).not.toBeDisabled();
    expect(button.querySelector("[data-slot=spinner]")).toBeInTheDocument();
    expect(screen.getByText("Iniciar sesión")).toHaveClass("invisible");
  });

  it("ignores clicks and never submits its form twice", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn((event: SubmitEvent) => event.preventDefault());
    const onClick = jest.fn();
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <input aria-label="Correo" />
        <Button type="submit" busy onClick={onClick}>
          Guardar
        </Button>
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.type(screen.getByLabelText("Correo"), "a{Enter}");

    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("sends once on a double click, before the request is drawn (6-05)", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    const onSubmit = jest.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Button busy={false} onClick={onClick}>
          Cancelar clase
        </Button>
        <Button type="submit" busy={false}>
          Guardar
        </Button>
      </form>,
    );

    await user.dblClick(screen.getByRole("button", { name: "Cancelar clase" }));
    await user.dblClick(screen.getByRole("button", { name: "Guardar" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows no spinner and works normally when not busy", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Guardar</Button>);

    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).not.toHaveAttribute("aria-busy");
    expect(button.querySelector("[data-slot=spinner]")).toBeNull();
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("a button that says what it sends (W15)", () => {
  it("draws the ring and the words while it is busy", () => {
    render(
      <Button busy busyLabel="Subiendo el QR…">
        Subir un QR nuevo
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Subiendo el QR…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("[data-slot=spinner]")).not.toBeNull();
    expect(screen.queryByText("Subir un QR nuevo")).toBeNull();
  });
});
