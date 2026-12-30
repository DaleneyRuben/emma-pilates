import {
  getGetAdminClientQueryKey,
  getListAdminClientsQueryKey,
  recordAllowanceAdjustment,
  type RecordAllowanceAdjustmentDtoReason,
} from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminFetch } from "../../api/fetcher";
import {
  idempotencyHeaders,
  useIdempotencyKey,
} from "../../api/idempotency-key";
import { ActionButton } from "../../components/panel/action-rows";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { Input } from "../../components/ui/input";

const forms = {
  class_return: {
    open: "Devolver una clase",
    title: "¿Registrar una clase devuelta?",
    confirm: "Registrar devolución",
    note: "La clase vuelve al plan vigente.",
  },
} as const;

// PAY-006's form for the allowance adjustment the Administrator already has
// (BKM-008): a returned class. Courtesy classes ended 2026-11-27.
export function AllowanceAdjustmentAction({
  clientId,
  reason,
}: {
  clientId: string;
  reason: Extract<RecordAllowanceAdjustmentDtoReason, "class_return">;
}) {
  const copy = forms[reason];
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [classes, setClasses] = useState("1");
  const [failure, setFailure] = useState<string | null>(null);
  const count = Number(classes);
  // The next return of the same classes is another one, so it needs its own key.
  const [returned, setReturned] = useState(0);
  const keyFor = useIdempotencyKey();
  const record = useMutation({
    mutationFn: () =>
      recordAllowanceAdjustment(
        clientId,
        { classes: count, reason },
        idempotencyHeaders(keyFor({ clientId, count, returned })),
        adminFetch,
      ),
  });

  const confirm = async () => {
    setFailure(null);
    try {
      await record.mutateAsync();
      setReturned((times) => times + 1);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getGetAdminClientQueryKey(clientId),
        }),
        queryClient.invalidateQueries({
          queryKey: getListAdminClientsQueryKey(),
        }),
      ]);
      setOpen(false);
    } catch {
      setFailure("No pudimos registrar la clase. Inténtalo de nuevo.");
    }
  };

  return (
    <ActionButton
      label={copy.open}
      onClick={() => {
        setFailure(null);
        setOpen(true);
      }}
    >
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={copy.title}
        confirmLabel={copy.confirm}
        tone="primary"
        pending={!Number.isInteger(count) || count < 1}
        busy={record.isPending}
        onConfirm={() => void confirm()}
      >
        <p>{copy.note}</p>
        <label className="flex flex-col gap-1.5">
          <span className="tipo-compacto-500 text-texto">Clases</span>
          <Input
            aria-label="Clases"
            type="number"
            min={1}
            value={classes}
            onChange={(event) => setClasses(event.target.value)}
          />
        </label>
        {failure === null ? null : <InlineError>{failure}</InlineError>}
      </ConfirmDialog>
    </ActionButton>
  );
}
