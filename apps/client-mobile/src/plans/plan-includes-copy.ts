/** «Qué incluye»'s classes line (E9): singular for one class, the branches when there are several. */
export function classesIncluded(count: number, activeBranchCount: number | undefined): string {
  const classes = count === 1 ? "1 clase presencial" : `${count} clases presenciales`;
  return activeBranchCount !== undefined && activeBranchCount > 1
    ? `${classes} en cualquier sucursal`
    : classes;
}
