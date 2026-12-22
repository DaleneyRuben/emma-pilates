import { waitFor } from "@testing-library/react";

/** The list row (phone, or beside an open record) that leads with `title`. */
export const findListRow = (title: string): Promise<HTMLElement> =>
  waitFor(() => {
    const row = [
      ...document.querySelectorAll<HTMLElement>("tr[data-compact]"),
    ].find((candidate) => compactCard(candidate).title?.includes(title));
    if (row === undefined) throw new Error(`No list row for ${title}`);
    return row;
  });

// FIX-088 (Tablas en celular A): what a row's phone card shows, part by part.
export function compactCard(row: HTMLElement) {
  const part = (name: string) =>
    row.querySelector(`[data-part="${name}"]`)?.textContent ?? null;
  return {
    compact: row.hasAttribute("data-compact"),
    title: part("title"),
    detail: part("detail"),
    status: part("status"),
    labels: [...row.querySelectorAll("td[data-label]")].length,
  };
}
