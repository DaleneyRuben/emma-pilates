import { holdsEveryBranch } from "../people-search";
import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMemberDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Form } from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import { PhoneFormField } from "../../components/form/phone-field";
import { phoneValue } from "../../components/form/phone-value";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { activeBranchesQueryOptions } from "../../shell/branch/branch-queries";
import type { StaffRole } from "../people-search";
import { DeactivateAction } from "./staff-account-actions";
import { EmailLimitNotice } from "./staff-email-limit";
import { useEmailLimit } from "./use-email-limit";
import {
  ActiveEmailField,
  EmailChangeDialog,
  PendingEmailChange,
} from "./staff-email-change";
import { firstName, sameEmail } from "./staff-format";
import { isApiError } from "../../api/problem";
import {
  CancelInvitationAction,
  PendingInvitation,
} from "./staff-pending-invitation";
import { StaffContactField } from "./staff-contact-field";
import {
  staffEditSchema,
  type StaffFormInput,
  type StaffFormOutput,
} from "./staff-form-schema";
import { StaffPhotoBlock } from "./staff-photo-block";
import { isAccountEmailLimit, staffProblem } from "./staff-problems";
import { useStaffChange } from "./staff-queries";
import { StaffRoleFields } from "./staff-role-fields";
import { StaffFormSection } from "./staff-form-section";
import { TrainerReferralCodeField } from "./trainer-referral-code-field";
import { useReferralCodeDraft } from "./use-referral-code-draft";
import { StaffSalarySection } from "./salary/staff-salary-section";
import { useStaffSalaryDraft } from "./salary/use-staff-salary-draft";
import { StaffPayPeriodSection } from "./pay-period/staff-pay-period-section";
import { usePayPeriodDraft } from "./pay-period/use-pay-period-draft";

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

// AW24 edit: contact, Role and Branches are separate backend commands; a
// Role change carries the new Branches so both land together (IDN-007).
// FIX-038: the name and the phone go first, as one contact command.
// FIX-091 (W14 A): one page by sections under one «Guardar cambios», which
// also saves a Trainer's code, before anything else so a refused code
// changes nothing.
export function StaffEditForm({
  member,
  onDone,
}: {
  member: StaffMemberDto;
  onDone: (notice?: string) => void;
}) {
  const change = useStaffChange();
  const branches = useQuery(activeBranchesQueryOptions());
  const [failure, setFailure] = useState<string | null>(null);
  const limit = useEmailLimit();
  const form = useForm<StaffFormInput, unknown, StaffFormOutput>({
    resolver: zodResolver(staffEditSchema(member.phone)),
    defaultValues: {
      name: member.name,
      email: member.email,
      phone: phoneValue(member.phone),
      role: member.role as StaffRole,
      gender: member.gender,
      branchIds: member.branchIds,
    },
  });
  const role = useWatch({ control: form.control, name: "role" });
  const gender = useWatch({ control: form.control, name: "gender" });
  const typedEmail = useWatch({ control: form.control, name: "email" });
  // FIX-039: the change waiting for the new address, kept from each answer.
  const [pending, setPending] = useState(member.pendingEmail);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<StaffFormOutput | null>(null);
  const active = member.status === "active";
  const trainer = member.role === "trainer";
  const referral = useReferralCodeDraft(member.id, trainer);
  // Owner, 2026-11-28: the salary saves with «Guardar cambios», after the
  // code and before the contact, so a refused one changes nothing.
  const salary = useStaffSalaryDraft(member.id, member.role as StaffRole);
  // AFT-026: a Trainer's period saves the same way, after her salary.
  const payPeriod = usePayPeriodDraft(member.id, trainer);

  // A Branch archived since the assignment has no chip and the backend
  // refuses its id (`invalid_branch_assignment`): only the ids the chips
  // can show are compared and sent.
  const shown = (ids: readonly string[]): string[] =>
    branches.data === undefined
      ? [...ids]
      : ids.filter((id) => branches.data.some((branch) => branch.id === id));

  const save = async ({
    name,
    email,
    phone,
    role: next,
    gender: nextGender,
    branchIds: chosen,
  }: StaffFormOutput) => {
    setFailure(null);
    setEmailNotice(null);
    const emailChanged = active && !sameEmail(email, member.email);
    const branchIds = shown(chosen);
    // FIX-081: the gender travels with the contact, only when it changed.
    const genderChanged = nextGender !== member.gender;
    const contactChanged =
      name !== member.name || phone !== member.phone || genderChanged;
    const roleChanged = next !== member.role;
    // Her period only while she stays a Trainer (the API refuses the rest).
    const periodChanged = next === "trainer" && payPeriod.changed;
    const branchesChanged =
      !holdsEveryBranch(next) && !sameSet(branchIds, shown(member.branchIds));
    if (
      !contactChanged &&
      !roleChanged &&
      !branchesChanged &&
      !emailChanged &&
      !referral.changed &&
      !salary.changed &&
      !periodChanged
    ) {
      onDone();
      return;
    }
    if (!(await referral.save())) return;
    if (!(await salary.save())) return;
    if (periodChanged && !(await payPeriod.save())) return;
    let contactSaved = false;
    let othersSaved = false;
    try {
      if (contactChanged) {
        await change.mutateAsync({
          kind: "contact",
          staffMemberId: member.id,
          name,
          phone,
          ...(genderChanged ? { gender: nextGender } : {}),
        });
        contactSaved = true;
      }
      if (roleChanged || branchesChanged) {
        await change.mutateAsync(
          roleChanged
            ? {
                kind: "role",
                staffMemberId: member.id,
                input: holdsEveryBranch(next)
                  ? { role: next }
                  : { role: next, branchIds },
              }
            : { kind: "branches", staffMemberId: member.id, branchIds },
        );
      }
      othersSaved = true;
      if (!emailChanged) {
        onDone(`Guardamos los cambios de ${name}.`);
        return;
      }
      // The panel stays open on the change waiting for the new address.
      const updated = await change.mutateAsync({
        kind: "requestEmailChange",
        staffMemberId: member.id,
        email: email.trim(),
      });
      setPending(updated.pendingEmail);
      form.resetField("email", { defaultValue: member.email });
      if (contactChanged || roleChanged || branchesChanged) {
        setEmailNotice(`Guardamos los cambios de ${name}.`);
      }
    } catch (error) {
      if (othersSaved && emailChanged) {
        // The other changes landed before the email request failed.
        if (contactChanged || roleChanged || branchesChanged) {
          setEmailNotice(
            "Guardamos el nombre, el teléfono, el rol y las sucursales, pero no el correo.",
          );
        }
        if (isAccountEmailLimit(error)) {
          limit.start("account", error.problem.retryAfterSeconds ?? 0);
          return;
        }
        if (isApiError(error) && error.code === "email_throttled") {
          limit.start("recipient", error.problem.retryAfterSeconds ?? 0);
          return;
        }
        const problem = staffProblem(error);
        if (problem.field === "email") {
          form.setError("email", { message: problem.message });
        } else {
          setFailure(problem.message);
        }
        return;
      }
      const problem = staffProblem(error);
      // The contact landed before the Role or Branches failed.
      const saved = contactSaved
        ? "Guardamos el nombre y el teléfono, pero no el resto. "
        : "";
      if (problem.field === "branchIds") {
        form.setError("branchIds", { message: problem.message });
        if (saved !== "") setFailure(saved.trim());
      } else {
        setFailure(`${saved}${problem.message}`);
      }
    }
  };

  const submit = form.handleSubmit(async (values) => {
    if (active && !sameEmail(values.email, member.email)) {
      setConfirming(values);
      return;
    }
    await save(values);
  });

  const confirmEmail = async () => {
    if (confirming === null) return;
    const values = confirming;
    setConfirming(null);
    await save(values);
  };

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          {/* A limit notice stays first in the body (AW24). */}
          <EmailLimitNotice limit={limit} />
          <StaffFormSection title="Datos">
            <StaffPhotoBlock member={member} />
            <StaffContactField control={form.control} name="name" />
            {member.status === "pending" ? (
              <PendingInvitation limit={limit} member={member} />
            ) : (
              <>
                <ActiveEmailField
                  control={form.control}
                  current={member.email}
                  name={member.name}
                  typed={typedEmail}
                />
                {pending === null ? null : (
                  <PendingEmailChange
                    limit={limit}
                    member={member}
                    pending={pending}
                    onResent={setPending}
                    onCancelled={() => {
                      setPending(null);
                      setEmailNotice(
                        `Cancelamos el cambio. ${firstName(member.name)} sigue entrando con ${member.email}.`,
                      );
                    }}
                  />
                )}
                {emailNotice === null ? null : (
                  <p role="status" className="tipo-secundario text-texto">
                    {emailNotice}
                  </p>
                )}
              </>
            )}
            <PhoneFormField control={form.control} name="phone" />
          </StaffFormSection>
          <StaffFormSection title="Rol y sucursales">
            <StaffRoleFields
              control={form.control}
              role={role}
              gender={gender}
              branchNote={`Si sacas una sucursal, sus clases ya asignadas no se reasignan solas.${
                trainer
                  ? " Cámbialas de instructora en Horario antes de guardar."
                  : ""
              }`}
            />
          </StaffFormSection>
          {trainer && role === "trainer" ? (
            <StaffPayPeriodSection draft={payPeriod} />
          ) : null}
          {trainer ? (
            <StaffFormSection title="Código de invitación">
              <TrainerReferralCodeField draft={referral} />
            </StaffFormSection>
          ) : null}
          <StaffSalarySection draft={salary} role={member.role as StaffRole} />
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {member.status === "pending" ? (
              <CancelInvitationAction
                member={member}
                onDone={onDone}
                onFailure={setFailure}
              />
            ) : (
              <DeactivateAction
                member={member}
                onDone={onDone}
                onFailure={setFailure}
              />
            )}
            <Button
              type="submit"
              size="lg"
              busy={form.formState.isSubmitting || change.isPending}
            >
              Guardar cambios
            </Button>
          </div>
        </SidePanelFooter>
      </form>
      <EmailChangeDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        member={member}
        newEmail={confirming?.email.trim() ?? ""}
        busy={change.isPending}
        onConfirm={() => void confirmEmail()}
      />
    </Form>
  );
}
