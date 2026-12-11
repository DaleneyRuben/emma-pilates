/**
 * Round 2 (C09): «Qué incluye» says where the classes can be taken; the
 * title already says how many. Only with more than one active Branch
 * (walkthrough finding 50).
 */
export function branchesIncluded(activeBranchCount: number | undefined): string | null {
  return activeBranchCount !== undefined && activeBranchCount > 1 ? "En cualquier sucursal" : null;
}
