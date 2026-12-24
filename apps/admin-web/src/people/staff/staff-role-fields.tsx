import {
  staffGenderOptions,
  staffRoleLabel,
  type StaffGenderCode,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { Control } from "react-hook-form";
import { ChoiceChips, CheckOptions } from "../../components/form/choice-chips";
import {
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "../../components/form/form";
import { SegmentedChoice } from "../../components/form/segmented-choice";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { activeBranchesQueryOptions } from "../../shell/branch/branch-queries";
import { holdsEveryBranch, staffRoles, type StaffRole } from "../people-search";
import type { StaffFormInput, StaffFormOutput } from "./staff-form-schema";

// FIX-081: the Roles read in the chosen gender, feminine until one is.
const roleOptions = (gender: StaffGenderCode | "") =>
  staffRoles.map(
    (role) => [role, staffRoleLabel(role, gender || undefined)] as const,
  );

function FieldTitle({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="block tipo-compacto-500 text-texto">
      {children}
    </span>
  );
}

// AW24: exactly one Role among five (follow-up 157); the Administrator's and
// the Coordinator's Branches are every Branch, so the picker becomes a
// read-only row.
export function StaffRoleFields({
  control,
  role,
  gender,
  branchNote,
}: {
  control: Control<StaffFormInput, unknown, StaffFormOutput>;
  role: StaffRole | "";
  gender: StaffGenderCode | "";
  /** Extra warning under the Branches (editing). */
  branchNote?: ReactNode;
}) {
  const branches = useQuery(activeBranchesQueryOptions());

  return (
    <>
      <FormField
        control={control}
        name="gender"
        render={({ field }) => (
          <FormItem className="gap-2">
            <FieldTitle>Género</FieldTitle>
            <SegmentedChoice
              legend="Género"
              name={field.name}
              value={field.value}
              options={staffGenderOptions}
              onChange={field.onChange}
            />
            <FormDescription>
              Para nombrar su rol: Coordinadora o Coordinador.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="role"
        render={({ field }) => (
          <FormItem className="gap-2">
            <FieldTitle>Rol</FieldTitle>
            <ChoiceChips
              legend="Rol"
              name={field.name}
              value={field.value}
              options={roleOptions(gender)}
              onChange={field.onChange}
              className="flex-wrap gap-1.5 [&>label]:flex-none"
            />
            <FormDescription>
              Un solo rol por persona: define qué app abre.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      {holdsEveryBranch(role) ? (
        <div className="flex flex-col gap-2">
          <FieldTitle>Sucursales asignadas</FieldTitle>
          <NeutralNotice icon="info" still>
            Todas las sucursales (implícito por el rol)
          </NeutralNotice>
        </div>
      ) : (
        <FormField
          control={control}
          name="branchIds"
          render={({ field }) => (
            <FormItem className="gap-2">
              <FieldTitle>Sucursales asignadas</FieldTitle>
              {branches.isPending ? (
                <p className="tipo-secundario text-texto">
                  Cargando sucursales…
                </p>
              ) : branches.isError ? (
                <InlineError>No pudimos cargar las sucursales.</InlineError>
              ) : (
                <CheckOptions
                  legend="Sucursales asignadas"
                  name={field.name}
                  values={field.value}
                  options={branches.data.map(
                    (branch) => [branch.id, branch.name] as const,
                  )}
                  onChange={field.onChange}
                />
              )}
              {branches.isSuccess ? (
                <FormDescription>{branchNote}</FormDescription>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </>
  );
}
