import { zodResolver } from "@hookform/resolvers/zod";
import { changeCurrentAccountPassword } from "@pilates/api-contracts";
import { Lock } from "../../components/ui/icons";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { adminFetch } from "../../api/fetcher";
import { useRequest } from "../../api/use-request";
import { isApiError } from "../../api/problem";
import {
  newPasswordField,
  withMatchingConfirmation,
} from "../../auth/password-fields";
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
  SidePanel,
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { PasswordInput } from "../../components/ui/password-input";

const changePasswordSchema = withMatchingConfirmation(
  z.object({
    currentPassword: z.string().min(1, "Escribe tu contraseña."),
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, "Escribe tu contraseña."),
  }),
);

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

const fields = [
  ["currentPassword", "Contraseña actual", "current-password"],
  ["newPassword", "Contraseña nueva", "new-password"],
  ["confirmPassword", "Confirmar contraseña", "new-password"],
] as const;

// AW33 (RW-marco-cambiar-contrasena): the signed-in change keeps this
// session and the backend revokes every other one (ADR-0030). It is not the
// reset flow.
export function ChangePasswordPanel({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      title="Cambiar contraseña"
    >
      <ChangePasswordForm onSaved={onSaved} />
    </SidePanel>
  );
}

function ChangePasswordForm({ onSaved }: { onSaved: () => void }) {
  const [failed, setFailed] = useState(false);
  const request = useRequest();
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onChange",
  });
  const { isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFailed(false);
    try {
      await request(() =>
        changeCurrentAccountPassword(
          {
            currentPassword: values.currentPassword,
            newPassword: values.newPassword,
          },
          undefined,
          adminFetch,
        ),
      );
      onSaved();
    } catch (error) {
      if (isApiError(error) && error.code === "current_password_incorrect") {
        form.setError("currentPassword", {
          message: "La contraseña actual no es correcta.",
        });
      } else {
        setFailed(true);
      }
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="contents">
        <SidePanelBody>
          <FormErrorSummary />
          {fields.map(([name, label, autoComplete]) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      icon={Lock}
                      autoComplete={autoComplete}
                      {...field}
                    />
                  </FormControl>
                  {name === "newPassword" && fieldState.error === undefined ? (
                    <FormDescription>Mínimo 8 caracteres.</FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          {failed ? (
            <InlineError>
              No pudimos guardar la contraseña. Inténtalo de nuevo.
            </InlineError>
          ) : null}
          <NeutralNotice icon="info">
            Tu sesión seguirá abierta en este navegador.
          </NeutralNotice>
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" busy={isSubmitting}>
            Guardar contraseña
          </Button>
        </SidePanelFooter>
      </form>
    </Form>
  );
}
