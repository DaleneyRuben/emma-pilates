import { render, screen } from "@testing-library/react";
import { Facts } from "./facts";

/** jsdom draws nothing: every line is as tall as the test says. */
const tall = (height: number, align = "start") => {
  jest
    .spyOn(HTMLElement.prototype, "offsetHeight", "get")
    .mockReturnValue(height);
  const real = window.getComputedStyle.bind(window);
  jest.spyOn(window, "getComputedStyle").mockImplementation((element) =>
    Object.assign(Object.create(real(element)) as CSSStyleDeclaration, {
      lineHeight: "20px",
      textAlign: align,
    }),
  );
};

const factsIn = (container: HTMLElement) =>
  [...container.querySelectorAll(".datos > span > span")].map(
    (fact) => fact.textContent,
  );

describe("Facts", () => {
  afterEach(() => jest.restoreAllMocks());

  it("leaves a line that fits as it came", () => {
    tall(20);
    const { container } = render(
      <Facts>Esperado Bs 1.340 · contado Bs 1</Facts>,
    );

    expect(screen.getByText("Esperado Bs 1.340 · contado Bs 1")).toBeVisible();
    expect(factsIn(container)).toEqual([]);
  });

  it("keeps each fact whole once the line wraps, and says the same", () => {
    tall(40);
    const { container } = render(
      <Facts>Esperado Bs 1.340 · contado Bs 1.340 · diferencia Bs 0</Facts>,
    );

    expect(factsIn(container)).toEqual([
      "Esperado Bs 1.340",
      " · contado Bs 1.340",
      " · diferencia Bs 0",
    ]);
    expect(container).toHaveTextContent(
      "Esperado Bs 1.340 · contado Bs 1.340 · diferencia Bs 0",
    );
  });

  it("puts the dot after its fact on a line set to the right", () => {
    tall(40, "right");
    const { container } = render(<Facts>50 lugares · 10 %</Facts>);

    expect(factsIn(container)).toEqual(["50 lugares · ", "10 %"]);
  });

  it("joins words, values and links, and keeps the line's own class", () => {
    tall(40);
    const version = "18.2";
    const { container } = render(
      <Facts>
        <span className="tabular">
          <a href="/clientas">Ana Ruiz</a> · {"Problema"} · iOS {version}
        </span>
      </Facts>,
    );

    expect(factsIn(container)).toEqual([
      "Ana Ruiz",
      " · Problema",
      " · iOS 18.2",
    ]);
    expect(container.firstElementChild).toHaveClass("tabular");
    expect(screen.getByRole("link", { name: "Ana Ruiz" })).toBeVisible();
  });

  it("adds nothing around what has no « · »", () => {
    tall(40);
    const { container } = render(<Facts>Una nota larga</Facts>);

    expect(container.innerHTML).toBe("Una nota larga");
  });
});
