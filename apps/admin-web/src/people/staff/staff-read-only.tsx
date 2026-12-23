import { staffRoleLabel, type StaffMemberDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { everyBranchesQueryOptions } from "../../catalog/branches/branch-queries";
import { SidePanelBody } from "../../components/panel/side-panel";
import { SummaryRow, SummaryRows } from "../../components/panel/summary-rows";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { namesById } from "../../lib/named";
import type { StaffRole } from "../people-search";
import { branchNames } from "./staff-format";
import { phoneWithFlag } from "../../lib/phone-number";
import { StaffPhotoBlock } from "./staff-photo-block";

/** Her contact, as read-only facts; `children` adds more of them. */
export function StaffContact({
  member,
  children,
}: {
  member: StaffMemberDto;
  children?: ReactNode;
}) {
  return (
    <SummaryRows>
      <SummaryRow label="Nombre">{member.name}</SummaryRow>
      <SummaryRow label="Correo">{member.email}</SummaryRow>
      <SummaryRow label="Teléfono" figure>
        {member.phone === null ? "Sin teléfono" : phoneWithFlag(member.phone)}
      </SummaryRow>
      {children}
    </SummaryRows>
  );
}

// The signed-in Administrator's own account (the backend refuses
// `own_staff_member`), a deactivated account (no reactivation yet) and what
// the Coordinator reads.
export function StaffReadOnly({
  member,
  icon,
  note,
}: {
  member: StaffMemberDto;
  icon: "info" | "lock";
  note: string;
}) {
  const branches = useQuery(everyBranchesQueryOptions());
  const names = namesById(branches.data ?? []);

  return (
    <SidePanelBody>
      <StaffPhotoBlock member={member} />
      <NeutralNotice icon={icon} still>
        {note}
      </NeutralNotice>
      <StaffContact member={member}>
        <SummaryRow label="Rol">
          {staffRoleLabel(member.role as StaffRole, member.gender)}
        </SummaryRow>
        <SummaryRow label="Sucursales asignadas">
          {branchNames(member, names)}
        </SummaryRow>
      </StaffContact>
    </SidePanelBody>
  );
}
