import { zodResolver } from "@hookform/resolvers/zod";
import type { AdminBranchDto } from "@pilates/api-contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { SecondAction } from "../../components/panel/second-action";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { Input } from "../../components/ui/input";
import { contactDefaults, contactSchema } from "./branch-contact";
import { BranchContactFields } from "./branch-contact-fields";
import { useBranchChange } from "./branch-queries";

const branchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(80, "Escribe hasta 80 caracteres."),
  address: z
    .string()
    .trim()
    .min(1, "Escribe la dirección.")
    .max(160, "Escribe hasta 160 caracteres."),
  ...contactSchema,
});

type BranchInput = z.input<typeof branchSchema>;
type BranchOutput = z.output<typeof branchSchema>;

const failureMessage = (error: unknown): string => {
  if (!isApiError(error)) return "No pudimos guardar. Inténtalo de nuevo.";
  switch (error.code) {
    case "branch_in_use":
      return "No puedes archivarla: tiene clases programadas o un horario semanal vigente.";
    case "branch_not_found":
      return "Esta sucursal ya no existe. Cierra el panel y vuelve a abrir la lista.";
    case "invalid_request":
    case "invalid_catalog_value":
      return "Revisa los datos: hay un valor que no es válido.";
    case "administration_access_denied":
      return "No tienes permiso para cambiar sucursales.";
    default:
      return "No pudimos guardar. Inténtalo de nuevo.";
  }
};

// AW20: name and address, with the Maps link and WhatsApp numbers the
// Client app shows (RW-ajustes-sucursal-editar-contacto); an existing Branch can also be archived, which
// the backend refuses while upcoming work still depends on it (ADM-001 A1).
export function BranchPanelForm({
  branch,
  onDone,
}: {
  branch: AdminBranchDto | undefined;
  onDone: () => void;
}) {
  const change = useBranchChange();
  const [failure, setFailure] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const form = useForm<BranchInput, unknown, BranchOutput>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: branch?.name ?? "",
      address: branch?.address ?? "",
      ...contactDefaults(branch),
    },
  });

  const submit = form.handleSubmit(async (input) => {
    setFailure(null);
    try {
      await change.mutateAsync(
        branch === undefined
          ? { kind: "create", input }
          : { kind: "update", branchId: branch.id, input },
      );
      onDone();
    } catch (error) {
      if (isApiError(error) && error.code === "branch_name_taken") {
        form.setError(
          "name",
          { message: "Ese nombre ya existe." },
          { shouldFocus: true },
        );
      } else {
        setFailure(failureMessage(error));
      }
    }
  });

  const archive = async () => {
    if (branch === undefined) return;
    setFailure(null);
    try {
      await change.mutateAsync({ kind: "archive", branchId: branch.id });
      setConfirming(false);
      onDone();
    } catch (error) {
      setConfirming(false);
      setFailure(failureMessage(error));
    }
  };

  const archived = branch?.archivedAt != null;

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input placeholder="Ej.: Equipetrol" {...field} />
                </FormControl>
                <FormDescription>
                  {branch === undefined
                    ? "Aparecerá en el selector de sucursal al guardarla."
                    : undefined}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Dirección</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <BranchContactFields />
          {branch === undefined ? null : (
            <NeutralNotice icon="info" still>
              Esta sucursal ya aparece en el selector de la barra superior y en
              cada registro que depende de ella (clases, insumos, gastos);
              renombrarla no mueve esos datos.
            </NeutralNotice>
          )}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" size="lg" busy={change.isPending}>
            Guardar
          </Button>
          {branch === undefined || archived ? null : (
            <SecondAction danger onClick={() => setConfirming(true)}>
              Archivar sucursal
            </SecondAction>
          )}
        </SidePanelFooter>
      </form>
      {branch === undefined ? null : (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`¿Archivar ${branch.name}?`}
          confirmLabel="Archivar"
          busy={change.isPending}
          onConfirm={() => void archive()}
        >
          <p>
            Deja de aparecer en el selector y no recibe clases nuevas. Su
            historial se conserva.
          </p>
        </ConfirmDialog>
      )}
    </Form>
  );
}
