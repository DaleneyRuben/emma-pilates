import { cn } from "../../lib/cn";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  getGetAdminClientQueryKey,
  getListAdminClientsQueryKey,
  updateAdminClientProfile,
  type AdminClientDetailDto,
} from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "../../components/ui/icons";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { adminFetch } from "../../api/fetcher";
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
import { Select } from "../../components/ui/select";
import { closeButtonClass } from "../../components/ui/sheet";
import { refreshContactLists } from "../contact-alerts/contact-lists";

const profileSchema = (stored: string | null) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Escribe el nombre de la clienta.")
      .max(100, "Usa como máximo 100 caracteres."),
    phone: keptOrRequiredPhone(stored),
    promotions: z.enum(["unknown", "refused"]),
  });

type ProfileInput = z.input<ReturnType<typeof profileSchema>>;
type ProfileValues = z.output<ReturnType<typeof profileSchema>>;

// IDN-009 (follow-up 156): the Administrator and the Coordinator correct a
// Client's name and phone in place; the login email stays hers (IDN-008).
// FIX-037 (follow-up 236): the phone is the «Celular» field; any change must
// be a valid mobile. Only what changed since the form opened is sent, so a
// name saved here never brings back a phone she changed meanwhile.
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
  const [opened] = useState(client);
  const refused = opened.promotionsRefused === true;
  const [failed, setFailed] = useState(false);
  const save = useMutation({
    mutationFn: async (values: ProfileValues) =>
      (
        await updateAdminClientProfile(
          client.id,
          {
            ...(values.name === opened.name ? {} : { name: values.name }),
            ...(values.phone === opened.phone ? {} : { phone: values.phone }),
            ...((values.promotions === "refused") === refused
              ? {}
              : { promotionsRefused: !refused }),
          },
          undefined,
          adminFetch,
        )
      ).data as AdminClientDetailDto,
  });
  const form = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileSchema(opened.phone)),
    defaultValues: {
      name: opened.name,
      phone: phoneValue(opened.phone),
      promotions: refused ? "refused" : "unknown",
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setFailed(false);
    try {
      const updated = await save.mutateAsync(values);
      queryClient.setQueryData(getGetAdminClientQueryKey(client.id), updated);
      await queryClient.invalidateQueries({
        queryKey: getListAdminClientsQueryKey(),
      });
      // «Para contactar» writes to her by this name, phone and mark.
      void refreshContactLists(queryClient);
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
              <X size={22} aria-hidden="true" />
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
          <FormField
            control={form.control}
            name="promotions"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Promociones</FormLabel>
                <FormControl>
                  <Select {...field}>
                    <option value="unknown">Sin indicar</option>
                    <option value="refused">No quiere recibirlas</option>
                  </Select>
                </FormControl>
                <FormDescription>
                  Los avisos de su plan y sus clases siguen igual.
                </FormDescription>
              </FormItem>
            )}
          />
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
        <Button
          type="submit"
          busy={save.isPending}
          className="min-[700px]:self-start"
        >
          Guardar cambios
        </Button>
      </form>
    </Form>
  );
}
