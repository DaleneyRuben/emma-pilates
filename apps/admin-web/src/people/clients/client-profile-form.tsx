import { cn } from "../../lib/cn";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  getGetAdminClientQueryKey,
  getListAdminClientsQueryKey,
  updateAdminClientProfile,
  type AdminClientDetailDto,
} from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { adminFetch } from "../../api/fetcher";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import { PhoneFormField } from "../../components/form/phone-field";
import {
  phoneValue,
  keptOrRequiredPhone,
} from "../../components/form/phone-value";
import {
  PanelBlock,
  SummaryBlock,
  SummaryRow,
} from "../../components/panel/summary-rows";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { Input } from "../../components/ui/input";
import { closeButtonClass } from "../../components/ui/sheet";

const profileSchema = (stored: string | null) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Escribe el nombre de la clienta.")
      .max(100, "Usa como máximo 100 caracteres."),
    phone: keptOrRequiredPhone(stored),
  });

type ProfileInput = z.input<ReturnType<typeof profileSchema>>;
type ProfileValues = z.output<ReturnType<typeof profileSchema>>;

// IDN-009 (follow-up 156): the Administrator and the Coordinator correct a
// Client's name and phone in place; the login email stays hers (IDN-008).
// FIX-037 (follow-up 236): the phone is the «Celular» field; a stored phone
// left untouched goes back as it was, and any change must be a valid mobile.
export function ClientProfileForm({
  client,
  onCancel,
  onSaved,
}: {
  client: AdminClientDetailDto;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState(false);
  const save = useMutation({
    mutationFn: async (values: ProfileValues) =>
      (
        await updateAdminClientProfile(
          client.id,
          {
            name: values.name,
            phone: values.phone,
          },
          undefined,
          adminFetch,
        )
      ).data as AdminClientDetailDto,
  });
  const form = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileSchema(client.phone)),
    defaultValues: { name: client.name, phone: phoneValue(client.phone) },
  });

  const submit = form.handleSubmit(async (values) => {
    setFailed(false);
    try {
      const updated = await save.mutateAsync(values);
      queryClient.setQueryData(getGetAdminClientQueryKey(client.id), updated);
      await queryClient.invalidateQueries({
        queryKey: getListAdminClientsQueryKey(),
      });
      onSaved();
    } catch {
      setFailed(true);
    }
  });

  // «Editar perfil» is at the end of the file and the form at its top.
  const { setFocus } = form;
  useEffect(() => setFocus("name"), [setFocus]);

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
        <PanelBlock
          title="Contacto"
          action={
            <button
              type="button"
              aria-label="Cerrar la edición"
              onClick={onCancel}
              className={cn(closeButtonClass, "-mr-2")}
            >
              <X size={22} strokeWidth={1.7} aria-hidden="true" />
            </button>
          }
        >
          <FormErrorSummary />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <PhoneFormField control={form.control} name="phone" />
        </PanelBlock>
        <SummaryBlock title="Correo">
          <SummaryRow label="Correo">
            <span className="wrap-anywhere">{client.email}</span>
          </SummaryRow>
        </SummaryBlock>
        <p className="tipo-secundario text-texto">
          La clienta cambia su correo desde su app.
        </p>
        {failed ? (
          <InlineError>
            No pudimos guardar los cambios. Inténtalo de nuevo.
          </InlineError>
        ) : null}
        <Button type="submit" busy={save.isPending} className="md:self-start">
          Guardar cambios
        </Button>
      </form>
    </Form>
  );
}
