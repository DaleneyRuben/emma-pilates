import { act, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { lazyPage } from "./lazy-page";

const missing = () =>
  Promise.reject<{ ThePage: () => null }>(
    new TypeError("Failed to fetch dynamically imported module: /page.js"),
  );

describe("a page opened without a connection (6-12)", () => {
  afterEach(() => jest.restoreAllMocks());

  it("says it could not be shown and stays in the web", async () => {
    jest.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const Page = lazyPage(missing, "ThePage");
    await act(async () => {
      render(
        <Suspense>
          <Page />
        </Suspense>,
      );
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No pudimos mostrar esta página.",
    );
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeVisible();
    // The router's mark of a reload was never left.
    expect(sessionStorage).toHaveLength(0);
  });
});
