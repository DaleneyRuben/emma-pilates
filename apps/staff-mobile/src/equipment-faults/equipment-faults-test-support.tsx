import { jsonResponse } from "../test-support";

const hour = 60 * 60_000;

export const reformerFault = {
  id: "issue-reformer",
  equipmentId: "equipment-reformer-2",
  equipmentKind: "reformer",
  equipmentNumber: 2,
  typeId: "type-reformer",
  typeName: "Reformer",
  quantity: null,
  writtenOff: false,
  description: "La correa del pie izquierdo se suelta cuando la clienta empuja.",
  outOfService: true,
  reportedAt: new Date(Date.now() - hour).toISOString(),
  reportedByName: "Daniela Ortiz",
  resolvedAt: null,
  resolvedByName: null,
};

export const balonesFault = {
  ...reformerFault,
  id: "issue-balones",
  equipmentId: null,
  equipmentKind: null,
  equipmentNumber: null,
  typeId: "type-balones",
  typeName: "Balones",
  quantity: 1,
  description: "Uno está pinchado y no se infla.",
  outOfService: false,
  reportedByName: "Camila Rojas",
};

export const resolvedFault = {
  ...reformerFault,
  id: "issue-cadillac",
  equipmentId: "equipment-cadillac-5",
  equipmentNumber: 5,
  typeName: "Cadillac",
  outOfService: false,
  description: "El resorte de la barra superior hace ruido.",
  resolvedAt: "2026-11-25T14:00:00.000Z",
  resolvedByName: "Ana Méndez",
};

export const writtenOffFault = {
  ...balonesFault,
  id: "issue-balones-old",
  quantity: 2,
  writtenOff: true,
  description: "Se reventaron en la clase de la tarde.",
  resolvedAt: "2026-11-17T14:00:00.000Z",
  resolvedByName: "Ana Méndez",
};

/**
 * `GET /administrator/equipment-issues?branchId&status&page&pageSize` per
 * Branch, and `POST …/:id/resolve`, over a list the spec can change.
 */
export function faultsApi(initial: Record<string, { open: unknown[]; resolved: unknown[] }>) {
  const state = structuredClone(initial) as Record<
    string,
    { open: { id: string }[]; resolved: { id: string }[] }
  >;
  const resolved: string[] = [];
  const handle = (url: string, init?: RequestInit): Response | undefined => {
    const [path, query = ""] = url.split("?");
    if (path === "/api/v1/administrator/equipment-issues") {
      const params = new URLSearchParams(query);
      const branch = state[params.get("branchId") ?? ""] ?? { open: [], resolved: [] };
      const items = params.get("status") === "resolved" ? branch.resolved : branch.open;
      const pageSize = Number(params.get("pageSize") ?? 20);
      return jsonResponse({
        items: items.slice(0, pageSize),
        page: 1,
        pageSize,
        totalItems: items.length,
      });
    }
    const match = /^\/api\/v1\/administrator\/equipment-issues\/([^/]+)\/resolve$/.exec(path);
    if (match !== null && init?.method === "POST") {
      for (const branch of Object.values(state)) {
        const issue = branch.open.find((item) => item.id === match[1]);
        if (issue === undefined) continue;
        branch.open = branch.open.filter((item) => item.id !== issue.id);
        branch.resolved.unshift(issue);
        resolved.push(issue.id);
        return jsonResponse({ ...issue, resolvedByName: "Carolina Rivas" });
      }
      return jsonResponse({ code: "equipment_issue_resolved", status: 409 }, 409);
    }
    return undefined;
  };
  return { handle, resolved };
}

/** Puts the faults API in front of a route fetcher. */
export function withFaults(
  fetcher: typeof globalThis.fetch,
  api: ReturnType<typeof faultsApi>,
): typeof globalThis.fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) =>
    api.handle(String(input), init) ?? fetcher(input, init)) as typeof globalThis.fetch;
}
