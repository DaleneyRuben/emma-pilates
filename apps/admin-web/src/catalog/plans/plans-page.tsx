import type { AdminPlanDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { ListFilter } from "../../components/table/list-filter";
import type { RowCard } from "../../components/table/list-row";
import { RowGlyph } from "../../components/ui/icon-disc";
import { FileText } from "../../components/ui/icons";
import { StatusPill } from "../../components/ui/status-pill";
import { formatBolivianos } from "../../lib/money";
import { CatalogPage, RowOpener } from "../catalog-page";
import type {
  PlanSearch,
  PlanVisibility,
  SearchChange,
} from "../catalog-search";
import { allowanceLabel, durationLabel, recommendedLabel } from "./plan-format";
import { PlanPanelForm } from "./plan-panel";
import { planListQueryOptions } from "./plan-queries";

const visibilityOptions: { value: PlanVisibility; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "visible", label: "Visibles" },
  { value: "hidden", label: "Ocultos" },
];

const Visibility = ({ plan }: { plan: AdminPlanDto }) =>
  plan.hiddenAt === null ? (
    <StatusPill tone="accion">Visible</StatusPill>
  ) : (
    <StatusPill tone="neutral">Oculto</StatusPill>
  );

const columns = createColumnHelper<AdminPlanDto>();

const planColumns = (open: (row: AdminPlanDto) => void) => [
  columns.accessor("name", {
    header: "Nombre",
    // RW-ajustes-planes-recomendacion: the tag beside the name.
    cell: ({ row }) => (
      <span className="flex flex-wrap items-center gap-2">
        <RowOpener
          label={row.original.name}
          onOpen={() => open(row.original)}
        />
        {row.original.badge === null ? null : (
          <StatusPill tone="neutral">{row.original.badge}</StatusPill>
        )}
      </span>
    ),
  }),
  columns.accessor("durationDays", {
    header: "Vigencia",
    cell: ({ getValue }) => durationLabel(getValue()),
  }),
  columns.accessor("recommendedWeeklyClasses", {
    header: "Recomendado",
    cell: ({ getValue }) => recommendedLabel(getValue()),
  }),
  columns.accessor("classAllowance", {
    header: "Clases incluidas",
    cell: ({ getValue }) => (
      <span className="tabular">{allowanceLabel(getValue())}</span>
    ),
  }),
  columns.accessor("priceCentavos", {
    header: "Precio",
    meta: { align: "right" },
    cell: ({ getValue }) => (
      <span className="tipo-compacto-500 tabular">
        {formatBolivianos(getValue())}
      </span>
    ),
  }),
  columns.accessor("hiddenAt", {
    header: "Visibilidad",
    cell: ({ row }) => <Visibility plan={row.original} />,
  }),
];

// 100, 130, 130, 110 and 110 px at 1440; narrower columns leave the name its
// place at 1024.
const planColumnWidths =
  "minmax(0,1.6fr) clamp(64px,6.95vw,100px) clamp(98px,9.03vw,130px) clamp(116px,9.03vw,130px) clamp(72px,7.64vw,110px) clamp(80px,7.64vw,110px)";

// RW-ajustes-planes-cel: only what a Plan has under its name.
const planCard = (
  row: AdminPlanDto,
  open: (row: AdminPlanDto) => void,
): RowCard => {
  const extras = [
    row.recommendedWeeklyClasses === null
      ? undefined
      : `Recomendado: ${recommendedLabel(row.recommendedWeeklyClasses)}`,
    row.badge === null ? undefined : `Etiqueta: ${row.badge}`,
  ].filter((extra) => extra !== undefined);
  return {
    avatar: <RowGlyph icon={FileText} />,
    title: <RowOpener label={row.name} onOpen={() => open(row)} />,
    lines: [
      `${durationLabel(row.durationDays)} · ${allowanceLabel(row.classAllowance)}`,
      ...(extras.length === 0 ? [] : [extras.join(" · ")]),
    ],
    amount: formatBolivianos(row.priceCentavos),
    tagBeside: false,
    status: () => <Visibility plan={row} />,
  };
};

// AW04: the Plan catalog Clients buy from in the app.
export function PlansPage({
  search,
  onSearchChange,
}: {
  search: PlanSearch;
  onSearchChange: SearchChange<PlanSearch>;
}) {
  const query = useQuery(
    planListQueryOptions({
      visibility: search.visibility,
      page: search.page,
      pageSize: search.pageSize,
    }),
  );

  return (
    <CatalogPage
      title="Planes"
      createLabel="Nuevo plan"
      loadingMessage="Cargando planes…"
      loadingRows={5}
      what="los planes"
      emptyMessage="No hay planes con este filtro."
      panelTitles={{ create: "Nuevo plan", edit: "Editar plan" }}
      filter={
        <ListFilter
          label="Visibilidad"
          value={search.visibility}
          options={visibilityOptions}
          onChange={(visibility) => onSearchChange({ visibility, page: 1 })}
        />
      }
      search={search}
      onPageChange={(page) => onSearchChange({ page })}
      query={query}
      columns={planColumns}
      template={planColumnWidths}
      columnGap={20}
      card={planCard}
      renderForm={(plan, done) => <PlanPanelForm plan={plan} onDone={done} />}
    />
  );
}
