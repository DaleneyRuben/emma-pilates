import { zodResolver } from "@hookform/resolvers/zod";
import {
  confirmPayment,
  rejectPayment,
  type PaymentReviewDto,
} from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { adminFetch } from "../api/fetcher";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { FormErrorSummary } from "../components/form/form-error-summary";
import { usePanelBack } from "../components/panel/panel-back";
import { Button } from "../components/ui/button";
import { Check } from "../components/ui/icons";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { Textarea } from "../components/ui/textarea";
import { boliviaToday, formatLongDay } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import {
  refreshAfterDecision,
  type DecisionOutcome,
} from "./payment-decision-cache";
import { activePlanRefusal, decisionProblem } from "./payment-problems";
import { paymentReviewQueryOptions } from "./payment-queries";

// The Client reads this reason in her app and notification (PAY-002), the
// backend's 1–300 characters after trimming.
const rejectionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Escribe el motivo del rechazo.")
    .max(300, "Escribe hasta 300 caracteres."),
});
type RejectionInput = z.input<typeof rejectionSchema>;
type RejectionOutput = z.output<typeof rejectionSchema>;

type Decision = { kind: "confirm" } | { kind: "reject"; reason: string };

function useDecision(review: PaymentReviewDto, clientId: string) {
  const queryClient = useQueryClient();
  const refresh = (outcome: DecisionOutcome) =>
    refreshAfterDecision(queryClient, {
      outcome,
      paymentId: review.id,
      clientId,
    });

  const mutation = useMutation({
    mutationFn: (decision: Decision) =>
      decision.kind === "confirm"
        ? confirmPayment(review.id, undefined, adminFetch)
        : rejectPayment(
            review.id,
            { reason: decision.reason },
            undefined,
            adminFetch,
          ),
    onSuccess: (_result, decision) =>
      refresh(decision.kind === "confirm" ? "confirmed" : "rejected"),
  });

  // After a conflict the review is read again: a settled Payment shows its
  // new state; one still pending was refused because of an active Plan.
  const afterConflict = async (): Promise<string | null> => {
    await refresh("unknown");
    const fresh = await queryClient.fetchQuery(
      paymentReviewQueryOptions(review.id),
    );
    return fresh.state === "pending" ? activePlanRefusal : null;
  };

  return { mutation, afterConflict };
}

// AW29 footer: confirming asks first (it starts the Plan and cannot be
// undone); "Rechazar" unfolds the mandatory reason instead of the buttons.
export function PaymentDecision({
  review,
  clientId,
  rejecting,
  onRejecting: setRejecting,
  onFailure: setFailure,
  onDone,
}: {
  review: PaymentReviewDto;
  clientId: string;
  /** The reason is being written, in the buttons' place. */
  rejecting: boolean;
  onRejecting: (rejecting: boolean) => void;
  /** Why it did not go through, said over the buttons. */
  onFailure: (failure: string | null) => void;
  onDone: (notice: string) => void;
}) {
  const { mutation, afterConflict } = useDecision(review, clientId);
  const [confirming, setConfirming] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const form = useForm<RejectionInput, unknown, RejectionOutput>({
    resolver: zodResolver(rejectionSchema),
    defaultValues: { reason: "" },
  });

  // A confirmation moves a Start Date already reached to today; a later one
  // (a chosen date, a renewal queued after the current Plan) stays.
  const startsLater =
    review.startsOn !== undefined && review.startsOn > boliviaToday()
      ? formatLongDay(review.startsOn)
      : null;
  const startsWhen = startsLater === null ? "hoy" : `el ${startsLater}`;
  // FIX-052 (n.º 47): her next Plan, queued after the one she still has.
  const nextPlan = startsLater !== null && review.nextPlan === true;
  // An Evaluation starts no Plan; its words are the notice the Client gets.
  const evaluation = review.kind === "evaluation";
  const outcome = evaluation
    ? "su evaluación quedó reservada"
    : nextPlan
      ? `próximo plan programado desde el ${startsLater}`
      : `su plan ${review.planName} empieza ${startsWhen}`;
  const confirmedNotice = `Pago de ${review.clientName} confirmado: ${outcome}.`;

  const decide = async (decision: Decision) => {
    setFailure(null);
    try {
      await mutation.mutateAsync(decision);
      onDone(
        decision.kind === "confirm"
          ? confirmedNotice
          : `Pago de ${review.clientName} rechazado: le avisamos el motivo.`,
      );
    } catch (error) {
      setConfirming(false);
      const problem = decisionProblem(error);
      if (problem.kind === "conflict") {
        setFailure(await afterConflict());
      } else if (problem.kind === "reason") {
        form.setError("reason", { message: problem.message });
      } else {
        setFailure(problem.message);
      }
    }
  };

  // RW-pagos-rechazar has no «Cancelar»: closing goes back to the payment.
  // While the rejection is being sent, it closes the panel as before.
  usePanelBack(rejecting && !mutation.isPending, () => {
    form.reset();
    setFailure(null);
    setRejecting(false);
    setCancelled(true);
  });

  const submitRejection = form.handleSubmit((values) =>
    decide({ kind: "reject", reason: values.reason }),
  );

  return (
    <>
      {rejecting ? (
        <Form {...form}>
          <form
            onSubmit={submitRejection}
            noValidate
            className="flex flex-1 flex-col gap-3"
          >
            <FormErrorSummary />
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Motivo del rechazo</FormLabel>
                  <FormControl>
                    <Textarea
                      // The buttons are gone; the reason is the next step.
                      autoFocus
                      placeholder="Ej.: el monto no coincide con el pago recibido."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    La clienta verá este mensaje para corregir y volver a
                    enviar.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              variant="destructive"
              busy={mutation.isPending}
              className="min-[700px]:mt-auto min-[700px]:self-start"
            >
              Confirmar rechazo
            </Button>
          </form>
        </Form>
      ) : (
        // One under the other, as wide, where a row has no room for both.
        <div className="@container mt-auto">
          <div className="flex flex-col gap-2.5 min-[700px]:@xs:flex-row">
            <Button
              disabled={mutation.isPending}
              onClick={() => setConfirming(true)}
            >
              <Check aria-hidden="true" />
              Confirmar pago
            </Button>
            <Button
              variant="destructive"
              disabled={mutation.isPending}
              // Back from the reason, focus returns to the button it left.
              autoFocus={cancelled}
              onClick={() => {
                setFailure(null);
                setRejecting(true);
              }}
            >
              Rechazar
            </Button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`¿Confirmar el pago de ${review.clientName}?`}
        confirmLabel="Confirmar pago"
        confirmIcon={Check}
        tone="primary"
        busy={mutation.isPending}
        onConfirm={() => void decide({ kind: "confirm" })}
      >
        <p>
          Verifica que {formatBolivianos(review.amountDueCentavos)} llegó a la
          cuenta del estudio. Al confirmar, su{" "}
          {evaluation
            ? "evaluación queda reservada"
            : `${nextPlan ? "próximo plan" : "plan"} ${review.planName} empieza ${startsWhen}`}{" "}
          y le avisamos.
        </p>
      </ConfirmDialog>
    </>
  );
}
