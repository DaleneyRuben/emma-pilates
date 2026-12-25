import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FilterChips } from "./filter-chips";

describe("FilterChips (FIX-091)", () => {
  const options = [
    { value: undefined, label: "Todos" },
    { value: "new", label: "Sin leer", count: 19 },
  ] as const;

  it("marks the chosen chip pressed and shows each count after a dot", () => {
    render(
      <FilterChips
        label="Filtrar comentarios"
        value="new"
        options={options}
        onChange={() => {}}
      />,
    );

    const group = screen.getByRole("group", { name: "Filtrar comentarios" });
    expect(group).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sin leer · 19" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("reports the chosen value, undefined for the catch-all chip", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <FilterChips
        label="Filtrar comentarios"
        value="new"
        options={options}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Todos" }));

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("fades the side of the row that has more to see", () => {
    const width = jest
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(300);
    const content = jest
      .spyOn(HTMLElement.prototype, "scrollWidth", "get")
      .mockReturnValue(500);
    render(
      <FilterChips
        label="Filtrar comentarios"
        value="new"
        options={options}
        onChange={() => {}}
      />,
    );
    const row = screen.getByRole("group", { name: "Filtrar comentarios" });

    expect(row.className).toMatch(/to_right,black_/);
    row.scrollLeft = 200;
    fireEvent.scroll(row);
    expect(row.className).toMatch(/to_left,black_/);
    width.mockRestore();
    content.mockRestore();
  });

  it("keeps the chosen chip whole when the counts arrive after it", () => {
    let chipRight = 200;
    const place = jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        const [left, right] =
          this.getAttribute("aria-pressed") === "true"
            ? [chipRight - 80, chipRight]
            : [0, 300];
        return { left, right } as DOMRect;
      });
    const chips = (
      all: readonly { value: string; label: string; count?: number }[],
      value = "new",
    ) => (
      <FilterChips
        label="Filtrar"
        value={value}
        options={all}
        onChange={() => {}}
      />
    );
    const { rerender } = render(chips([{ value: "new", label: "Nuevos" }]));
    const row = screen.getByRole("group", { name: "Filtrar" });
    expect(row.scrollLeft).toBe(0);

    chipRight = 290;
    rerender(chips([{ value: "new", label: "Nuevos", count: 12 }]));

    expect(row.scrollLeft).toBe(38);

    // Slid away by hand, a count that changes leaves the row there.
    chipRight = -40;
    fireEvent.scroll(row);
    rerender(chips([{ value: "new", label: "Nuevos", count: 13 }]));

    expect(row.scrollLeft).toBe(38);

    // Another chip, already whole when it is chosen, is followed again.
    chipRight = 200;
    rerender(chips([{ value: "read", label: "Leídos", count: 13 }], "read"));
    chipRight = 290;
    rerender(chips([{ value: "read", label: "Leídos", count: 140 }], "read"));

    expect(row.scrollLeft).toBe(76);
    place.mockRestore();
  });
});
