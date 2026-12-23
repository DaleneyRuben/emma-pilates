import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "../components/ui/icons";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { Button } from "../components/ui/button";
import { PasswordInput } from "../components/ui/password-input";
import { WarningRow } from "./auth-notices";
import { newPasswordField, withMatchingConfirmation } from "./password-fields";

const createPasswordSchema = withMatchingConfirmation(
  z.object({
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, "Escribe tu contraseña."),
  }),
);

type CreatePasswordValues = z.infer<typeof createPasswordSchema>;

export function CreatePasswordForm({
  failed,
  onSubmit,
}: {
  failed: boolean;
  onSubmit: (password: string) => Promise<void>;
}) {
  const form = useForm<CreatePasswordValues>({
    resolver: zodResolver(createPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onChange",
  });
  const { isSubmitting, isValid } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(values.newPassword);
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña nueva</FormLabel>
              <FormControl>
                <PasswordInput
                  icon={Lock}
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              {form.formState.errors.newPassword === undefined ? (
                <FormDescription>Mínimo 8 caracteres.</FormDescription>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirmar contraseña</FormLabel>
              <FormControl>
                <PasswordInput
                  icon={Lock}
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {failed ? (
          <WarningRow>
            No pudimos guardar la contraseña. Inténtalo de nuevo en unos
            minutos.
          </WarningRow>
        ) : null}
        <Button type="submit" size="lg" disabled={!isValid} busy={isSubmitting}>
          Guardar contraseña
        </Button>
      </form>
    </Form>
  );
}
