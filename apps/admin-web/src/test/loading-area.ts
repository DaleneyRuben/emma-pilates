import {
  screen,
  type BoundFunctions,
  type queries,
} from "@testing-library/react";

type Queries = BoundFunctions<typeof queries>;

// WEB-045, follow-up 345: a loading area is one status named with the
// page's Spanish label, holding only its soft rows and no text.
function expectRowsOnly(status: HTMLElement) {
  expect(status.querySelector("[data-slot=loading-rows]")).toBeInTheDocument();
  expect(status).toHaveTextContent("");
  return status;
}

export function expectLoadingArea(name: string, within: Queries = screen) {
  return expectRowsOnly(within.getByRole("status", { name }));
}

export async function findLoadingArea(name: string, within: Queries = screen) {
  return expectRowsOnly(await within.findByRole("status", { name }));
}
