import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMemberDto } from "@pilates/api-contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { isApiError } from "../../api/problem";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { PhoneFormField } from "../../components/form/phone-field";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { Input } from "../../components/ui/input";
import { parseBolivianos } from "../../lib/money";
import { formatWait, useCountdown } from "../../auth/use-countdown";
import { currentSessionQueryOptions } from "../../session/session-queries";
import { holdsEveryBranch } from "../people-search";
import { adminRoleOf } from "../../session/admin-role";
import { StaffBranchForm } from "./staff-branch-form";
import { StaffEditForm } from "./staff-edit-form";
import {
  emptyStaffForm,
  staffCreateSchema,
  type StaffFormInput,
  type StaffFormOutput,
} from "./staff-form-schema";
import {
  accountEmailLimitMessage,
  inviteAgainLater,
  isAccountEmailLimit,
  staffProblem,
} from "./staff-problems";
import { hasWorkingInvitation, useStaffChange } from "./staff-queries";
import { StaffReadOnly } from "./staff-read-only";
import { StaffRoleFields } from "./staff-role-fields";
import { PayPeriodField } from "./pay-period/pay-period-field";

const contactFields = [
  ["name", "Nombre", "text", "name"],
  ["email", "Correo electrónico", "email", "email"],
] as const;

const helpers: Partial<Record<keyof StaffFormInput, string>> = {
  email:
    "Le enviaremos un enlace de activación a este correo. Vence en 7 días.",
};

// AW24 create with follow-up 35: the new person gets an emailed Activation
// Link; nobody sees or relays a password.
function StaffCreateForm({ onDone }: { onDone: (notice?: string) => void }) {
  const change = useStaffChange();
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<string | null>(null);
  const [accountWait, startAccountWait] = useCountdown();
  const form = useForm<StaffFormInput, unknown, StaffFormOutput>({
    resolver: zodResolver(staffCreateSchema),
    defaultValues: emptyStaffForm(),
  });
  const role = useWatch({ control: form.control, name: "role" });
  const gender = useWatch({ control: form.control, name: "gender" });

  const submit = form.handleSubmit(
    async ({ payPeriod, evaluationPay, ...values }) => {
      setFailure(null);
      const evaluationPayCentavos = parseBolivianos(evaluationPay ?? "");
      try {
        const created = await change.mutateAsync({
          kind: "create",
          input: {
            ...values,
            branchIds: holdsEveryBranch(values.role) ? [] : values.branchIds,
            // AFT-026: only a Trainer chooses one; the API refuses it otherwise.
            ...(values.role === "trainer" ? { payPeriod } : {}),
            // V12-5: and only a Nutritionist is paid per Evaluation.
            ...(values.role === "nutritionist" && evaluationPayCentavos !== null
              ? { evaluationPayCentavos }
              : {}),
          },
        });
        onDone(
          created.invitationReopened === true
            ? `${created.name} ya tenía una invitación pendiente. La abrimos y enviamos un enlace nuevo; su rol, su género y sus sucursales no cambiaron.`
            : `Invitación enviada a ${values.email}: tiene 7 días para activar su cuenta.`,
        );
      } catch (error) {
        if (isAccountEmailLimit(error)) {
          startAccountWait(error.problem.retryAfterSeconds ?? 0);
          return;
        }
        // One code for two cases: an invitation still pending, whose link
        // works, and one that was cancelled, whose links do not.
        if (
          isApiError(error) &&
          error.code === "email_throttled" &&
          !(await hasWorkingInvitation(queryClient, values.email).catch(
            () => false,
          ))
        ) {
          setFailure(inviteAgainLater(error.problem.retryAfterSeconds ?? 0));
          return;
        }
        const problem = staffProblem(error);
        if (problem.field === undefined) {
          setFailure(problem.message);
        } else {
          form.setError(problem.field, { message: problem.message });
        }
      }
    },
  );

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          {contactFields.map(([name, label, type, autoComplete]) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <Input type={type} autoComplete={autoComplete} {...field} />
                  </FormControl>
                  <FormDescription>{helpers[name]}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <PhoneFormField
            control={form.control}
            name="phone"
            description="La asistente lo usa para escribirle por WhatsApp."
          />
          <StaffRoleFields control={form.control} role={role} gender={gender} />
          {role === "trainer" ? (
            <PayPeriodField control={form.control} />
          ) : null}
          {role === "nutritionist" ? (
            <FormField
              control={form.control}
              name="evaluationPay"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pago por evaluación</FormLabel>
                  <FormControl>
                    <Input inputMode="decimal" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
          {accountWait > 0 ? (
            <>
              <InlineError>{accountEmailLimitMessage}</InlineError>
              <p className="tipo-compacto-500 text-texto tabular">
                {`Podrás intentarlo en ${formatWait(accountWait)}.`}
              </p>
            </>
          ) : null}
        </SidePanelBody>
        <SidePanelFooter>
          <Button
            type="submit"
            disabled={accountWait > 0}
            busy={change.isPending}
          >
            Guardar
          </Button>
        </SidePanelFooter>
      </form>
    </Form>
  );
}

export function StaffPanelForm({
  member,
  onDone,
}: {
  member: StaffMemberDto | undefined;
  onDone: (notice?: string) => void;
}) {
  const { data: principal } = useQuery(currentSessionQueryOptions());
  const ownStaffMemberId =
    principal?.identity.kind === "staff"
      ? principal.identity.staffMemberId
      : undefined;

  // ADR-0102: the Coordinator reads Staff details. Decision 6 lets her
  // assign a Trainer's Branches; inviting and Roles stay with the
  // Administrator.
  if (principal !== undefined && adminRoleOf(principal) === "coordinator") {
    if (member === undefined) return null;
    if (member.role === "trainer" && member.status === "active") {
      return <StaffBranchForm member={member} onDone={onDone} />;
    }
    return (
      <StaffReadOnly
        member={member}
        icon="lock"
        note="Solo administración invita y cambia roles."
      />
    );
  }
  if (member === undefined) return <StaffCreateForm onDone={onDone} />;
  if (member.id === ownStaffMemberId) {
    return (
      <StaffReadOnly
        member={member}
        icon="info"
        note="Es tu cuenta: no puedes cambiar tu rol ni desactivarla desde aquí."
      />
    );
  }
  if (member.status === "deactivated") {
    return (
      <StaffReadOnly
        member={member}
        icon="lock"
        note="Esta cuenta está desactivada: ya no puede entrar."
      />
    );
  }
  return <StaffEditForm member={member} onDone={onDone} />;
}
