import { staffRoleLabel, type StaffMemberDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { useMemo } from "react";
import { everyBranchesQueryOptions } from "../../catalog/branches/branch-queries";
import { CatalogPage, RowOpener } from "../../catalog/catalog-page";
import type { SearchChange } from "../../catalog/catalog-search";
import { StaffPhoto } from "../../components/staff-photo";
import type { RowCard } from "../../components/table/list-row";
import { countedRange, countFormat } from "../../components/table/pagination";
import {
  FilterChips,
  type FilterChipOption,
} from "../../components/ui/filter-chips";
import { StatusPill } from "../../components/ui/status-pill";
import { namesById } from "../../lib/named";
import { type StaffRole, type StaffSearch } from "../people-search";
import { branchNames, statusPills } from "./staff-format";
import { useAdminRole } from "../../session/admin-role";
import { StaffPanelForm } from "./staff-panel";
import {
  activeStaffCountQueryOptions,
  staffTableQueryOptions,
} from "./staff-queries";
import { phoneWithFlag } from "../../lib/phone-number";

// FIX-081: a filter covers everyone, so it reads in the default feminine.
const roleOptions: FilterChipOption<StaffRole>[] = [
  { value: undefined, label: "Todos los roles" },
  { value: "trainer", label: "Instructoras" },
  { value: "assistant", label: "Asistentes" },
  { value: "nutritionist", label: "Nutricionistas" },
  { value: "coordinator", label: "Coordinadoras" },
  { value: "administrator", label: "Administradoras" },
];

const columns = createColumnHelper<StaffMemberDto>();

/** Follow-up 345: the team is always rows, drawn by `staffCard`. */
const staffColumns = [columns.accessor("name", { header: "Nombre" })];

const contactLine = (member: StaffMemberDto): string =>
  member.pendingEmail === null
    ? `${member.email} · ${member.phone === null ? "Sin teléfono" : phoneWithFlag(member.phone)}`
    : `Por confirmar: ${member.pendingEmail.email}`;

const staffCard = (
  member: StaffMemberDto,
  names: ReadonlyMap<string, string>,
  open: (member: StaffMemberDto) => void,
): RowCard => {
  const pill = statusPills[member.status];
  const branches = branchNames(member, names);
  return {
    avatar: <StaffPhoto name={member.name} photo={member.photo} size={40} />,
    title: <RowOpener label={member.name} onOpen={() => open(member)} />,
    lines: [
      [staffRoleLabel(member.role as StaffRole, member.gender), branches]
        .filter((part) => part !== "")
        .join(" · "),
      contactLine(member),
    ],
    status: (selected) => (
      <StatusPill tone={pill.tone} plain={selected}>
        {pill.label}
      </StatusPill>
    ),
  };
};

const activeLine = (count: number | undefined): string =>
  count === undefined
    ? "Todo el estudio"
    : `Todo el estudio · ${countFormat.format(count)} ${count === 1 ? "miembro activo" : "miembros activos"}`;

// AW23: the studio's Staff Members; the Role decides which app a person
// opens and the Branches where they work.
export function StaffPage({
  search,
  onSearchChange,
  onLinkSettled,
}: {
  search: StaffSearch;
  onSearchChange: SearchChange<StaffSearch>;
  /** Drops `miembro` from the address without a new history entry. */
  onLinkSettled?: () => void;
}) {
  const query = useQuery(staffTableQueryOptions(search));
  const branches = useQuery(everyBranchesQueryOptions());
  const names = useMemo(() => namesById(branches.data ?? []), [branches.data]);
  const active = useQuery(activeStaffCountQueryOptions());
  const administrator = useAdminRole() === "administrator";

  return (
    <CatalogPage
      title="Personal"
      subtitle={activeLine(active.data)}
      createLabel={administrator ? "Nuevo miembro" : undefined}
      loadingMessage="Cargando al personal…"
      what="al personal"
      emptyMessage="No hay miembros con este rol."
      panelTitles={{
        create: "Nuevo miembro",
        // The Coordinator only reads a member (follow-up 157).
        edit: administrator ? "Editar miembro" : (member) => member.name,
      }}
      filter={
        <FilterChips
          label="Rol"
          value={search.role === "all" ? undefined : search.role}
          options={roleOptions}
          onChange={(role) => onSearchChange({ role: role ?? "all", page: 1 })}
        />
      }
      search={search}
      openRowId={search.miembro}
      onLinkSettled={onLinkSettled}
      onPageChange={(page) => onSearchChange({ page })}
      rangeLabel={(window) => countedRange(window, "miembro", "miembros")}
      query={query}
      columns={() => staffColumns}
      rows
      beside
      card={(member, open) => staffCard(member, names, open)}
      renderForm={(member, done) => (
        <StaffPanelForm member={member} onDone={done} />
      )}
    />
  );
}
