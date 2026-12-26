import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMemberDto } from "@pilates/api-contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Form,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import { CheckOptions } from "../../components/form/choice-chips";
import { activeBranchesQueryOptions } from "../../shell/branch/branch-queries";
import { useQuery } from "@tanstack/react-query";
import type { ControllerRenderProps } from "react-hook-form";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { BranchNote } from "./branch-note";
import { staffProblem } from "./staff-problems";
import { useStaffChange } from "./staff-queries";
import { StaffContact } from "./staff-read-only";
import {
  trainerBranchesSchema,
  type TrainerBranchesInput,
} from "./staff-form-schema";
import { StaffPhotoBlock } from "./staff-photo-block";

function BranchChips({
  field,
}: {
  field: ControllerRenderProps<TrainerBranchesInput, "branchIds">;
}) {
  const branches = useQuery(activeBranchesQueryOptions());
  if (branches.isPending) {
    return <p className="tipo-secundario text-texto">Cargando sucursales…</p>;
  }
  if (branches.isError) {
    return <InlineError>No pudimos cargar las sucursales.</InlineError>;
  }
  return (
    <FormItem>
      <span aria-hidden="true" className="tipo-compacto-500 text-texto">
        Sucursales asignadas
      </span>
      <CheckOptions
        legend="Sucursales asignadas"
        name={field.name}
        values={field.value}
        options={branches.data.map(
          (branch) => [branch.id, branch.name] as const,
        )}
        onChange={field.onChange}
      />
      <FormDescription>
        <BranchNote trainer />
      </FormDescription>
      <FormMessage />
    </FormItem>
  );
}

// Decision 6: the Coordinator assigns a Trainer's Branches and nothing else.
export function StaffBranchForm({
  member,
  onDone,
}: {
  member: StaffMemberDto;
  onDone: (notice?: string) => void;
}) {
  const change = useStaffChange();
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<TrainerBranchesInput>({
    resolver: zodResolver(trainerBranchesSchema),
    defaultValues: { branchIds: member.branchIds },
  });

  const submit = form.handleSubmit(async ({ branchIds }) => {
    setFailure(null);
    try {
      await change.mutateAsync({
        kind: "branches",
        staffMemberId: member.id,
        branchIds,
      });
      onDone(`Guardamos las sucursales de ${member.name}.`);
    } catch (error) {
      const problem = staffProblem(error);
      if (problem.field === "branchIds") {
        form.setError("branchIds", { message: problem.message });
      } else {
        setFailure(problem.message);
      }
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          <StaffPhotoBlock member={member} />
          <NeutralNotice icon="info" still>
            Puedes cambiar sus sucursales y su foto. Invitar y cambiar roles lo
            hace Administración.
          </NeutralNotice>
          <StaffContact member={member} />
          <FormField
            control={form.control}
            name="branchIds"
            render={({ field }) => <BranchChips field={field} />}
          />
          {failure !== null ? <InlineError>{failure}</InlineError> : null}
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" busy={change.isPending}>
            Guardar
          </Button>
        </SidePanelFooter>
      </form>
    </Form>
  );
}
