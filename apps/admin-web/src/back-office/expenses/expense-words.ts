import type { PendingExpenseDto } from "@pilates/api-contracts";
import { monthName } from "../../lib/bolivia-time";

// A category is free text, so only the usual ones are known by their article.
const articles: Record<string, "el" | "la" | "los"> = {
  agua: "el",
  alquiler: "el",
  anuncios: "los",
  contador: "el",
  insumos: "los",
  internet: "el",
  limpieza: "la",
  luz: "la",
  mantenimiento: "el",
  software: "el",
};

/** «el alquiler»; «el pago de Servicios» where the article is not known. */
export function theExpense(category: string): string {
  const name = category.trim().toLowerCase();
  const article = articles[name];
  return article === undefined
    ? `el pago de ${category.trim()}`
    : `${article} ${name}`;
}

/** The month of a `YYYY-MM-01` date, by its name. */
export const monthNameOf = (date: string): string =>
  monthName(date.slice(0, 7));

/** Its category, or its detail beside another one of the same category. */
export const pendingName = (
  pending: PendingExpenseDto,
  all: readonly PendingExpenseDto[],
): string => {
  const twin = all.some(
    (other) =>
      other.expenseCategoryId === pending.expenseCategoryId &&
      other.recurringExpenseId !== pending.recurringExpenseId,
  );
  return twin && pending.detail !== null
    ? pending.detail
    : pending.expenseCategoryName;
};
