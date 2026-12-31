import type { AdminSupplyDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import {
  CatalogPage,
  RowOpener,
  type PanelAction,
} from "../../catalog/catalog-page";
import type { SearchChange } from "../../catalog/catalog-search";
import { NoBranchPage } from "../../components/page/no-branch-page";
import {
  countFormat,
  countedRange,
  type ListSearch,
} from "../../components/table/pagination";
import type { RowCard } from "../../components/table/list-row";
import { Button } from "../../components/ui/button";
import { IconDisc } from "../../components/ui/icon-disc";
import { Package } from "../../components/ui/icons";
import { StatusPill } from "../../components/ui/status-pill";
import { TextLink } from "../../components/ui/text-link";
import { useAdminRole } from "../../session/admin-role";
import type { Branch } from "../../shell/branch/branch-context";
import { useBranchSelection } from "../../shell/branch/use-branch-selection";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { SupplyMovementForm } from "./movement-panel";
import { unitsLabel } from "./supply-format";
import { SupplyPanelForm } from "./supply-panel";
import { supplyTableQueryOptions } from "./supply-queries";

// The Coordinator records movements but never edits a Supply (ADR-0108), so
// her rows name the Supply without opening it.
const movementAction = (
  branchId: string,
  kind: "withdrawal" | "restock",
  supply: AdminSupplyDto,
): PanelAction => ({
  label: kind === "withdrawal" ? "Registrar retiro" : "Registrar reposición",
  recordId: supply.id,
  render: (done) => (
    <SupplyMovementForm
      branchId={branchId}
      kind={kind}
      supplyId={supply.id}
      onDone={done}
    />
  ),
});

/** FIX-088 (Insumos B): each row logs its own Withdrawal or Restock. */
function MovementButtons({
  branchId,
  supply,
  act,
}: {
  branchId: string;
  supply: AdminSupplyDto;
  act: (action: PanelAction) => void;
}) {
  return (["withdrawal", "restock"] as const).map((kind) => {
    const action = movementAction(branchId, kind, supply);
    return (
      <Button
        key={kind}
        variant="neutral"
        size="sm"
        aria-label={`${action.label} de ${supply.name}`}
        // Nothing to withdraw from an empty Supply.
        disabled={kind === "withdrawal" && supply.quantityOnHand <= 0}
        onClick={(event) => {
          event.stopPropagation();
          act(action);
        }}
      >
        {kind === "withdrawal" ? "Retiro" : "Reposición"}
      </Button>
    );
  });
}

// Follow-up 345 (RW-insumos): the box, the Supply with its stock, its state
// and its actions; on the phone the row itself opens the edit.
const supplyCard =
  (branchId: string, managesCatalog: boolean, narrow: boolean) =>
  (
    supply: AdminSupplyDto,
    open: (row: AdminSupplyDto) => void,
    act: (action: PanelAction) => void,
  ): RowCard => {
    const movements = (
      <MovementButtons branchId={branchId} supply={supply} act={act} />
    );
    return {
      avatar: (
        <IconDisc>
          <Package size={20} aria-hidden="true" />
        </IconDisc>
      ),
      title:
        managesCatalog && narrow ? (
          <RowOpener
            label={supply.name}
            action={`Editar ${supply.name}`}
            onOpen={() => open(supply)}
          />
        ) : (
          supply.name
        ),
      lines: [`${unitsLabel(supply.quantityOnHand)} en stock`],
      // At or below the threshold (BKO-001 D8).
      status: (selected) => (
        <StatusPill
          tone={supply.lowStock ? "accion" : "neutral"}
          plain={selected}
        >
          {supply.lowStock ? "Stock bajo" : "Suficiente"}
        </StatusPill>
      ),
      chevron: narrow,
      ...(narrow
        ? { actions: <span className="flex gap-2">{movements}</span> }
        : {
            aside: (
              <span className="flex items-center gap-2">
                {movements}
                {managesCatalog ? (
                  <TextLink
                    className="ml-0.5"
                    aria-label={`Editar ${supply.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      open(supply);
                    }}
                  >
                    Editar
                  </TextLink>
                ) : null}
              </span>
            ),
          }),
    };
  };

// The rows are drawn by `supplyCard`; a list has no columns of its own.
const noColumns = () => [];

const lowStockLine = (branch: Branch, count: number | undefined) =>
  count === undefined
    ? `Sucursal ${branch.name}`
    : count === 0
      ? `Sucursal ${branch.name} · ningún insumo con stock bajo`
      : `Sucursal ${branch.name} · ${countFormat.format(count)} con stock bajo`;

function EmptySupplies({ managesCatalog }: { managesCatalog: boolean }) {
  return (
    <span className="flex flex-col items-center gap-1">
      <span>Todavía no hay insumos en esta sucursal.</span>
      {managesCatalog ? <span>Crea el primero con «Nuevo insumo».</span> : null}
    </span>
  );
}

function BranchSupplies({
  branch,
  search,
  onSearchChange,
}: {
  branch: Branch;
  search: ListSearch;
  onSearchChange: SearchChange<ListSearch>;
}) {
  const query = useQuery(supplyTableQueryOptions(branch.id, search));
  const managesCatalog = useAdminRole() === "administrator";
  const narrow = useIsNarrowViewport();

  return (
    <CatalogPage
      title="Insumos"
      subtitle={lowStockLine(branch, query.data?.lowStockCount)}
      createLabel={managesCatalog ? "Nuevo insumo" : undefined}
      loadingMessage="Cargando insumos…"
      loadingRows={4}
      what="los insumos"
      emptyMessage={<EmptySupplies managesCatalog={managesCatalog} />}
      panelTitles={{ create: "Nuevo insumo", edit: "Editar insumo" }}
      filter={null}
      search={search}
      onPageChange={(page) => onSearchChange({ page })}
      rangeLabel={(window) => countedRange(window, "insumo", "insumos")}
      query={query}
      rows
      beside
      detailWidth={420}
      columns={noColumns}
      card={supplyCard(branch.id, managesCatalog, narrow)}
      canOpen={() => managesCatalog}
      renderForm={(supply, done) => (
        <SupplyPanelForm branchId={branch.id} supply={supply} onDone={done} />
      )}
    />
  );
}

// AW08 with follow-ups 07 and 48: the selected Branch's consumables. FIX-088
// (Insumos B): only «Nuevo insumo» in the header; the history is Movimientos. Stock
// changes only through Withdrawals and Restocks (back-office/CONTEXT.md).
export function SuppliesPage({
  search,
  onSearchChange,
}: {
  search: ListSearch;
  onSearchChange: SearchChange<ListSearch>;
}) {
  const { selectedBranch, status } = useBranchSelection();
  if (selectedBranch === undefined) {
    return (
      <NoBranchPage
        title="Insumos"
        pending={status === "pending"}
        loadingMessage="Cargando insumos…"
        emptyTitle="Sin sucursal"
        emptyMessage="Todavía no hay sucursales activas. Crea una en Sucursales para llevar sus insumos."
      />
    );
  }
  return (
    <BranchSupplies
      key={selectedBranch.id}
      branch={selectedBranch}
      search={search}
      onSearchChange={onSearchChange}
    />
  );
}
