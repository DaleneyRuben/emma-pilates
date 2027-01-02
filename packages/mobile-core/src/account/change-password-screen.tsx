import { zodResolver } from "@hookform/resolvers/zod";
import { changeCurrentAccountPassword } from "@pilates/api-contracts";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { z } from "zod";

import { useOptionalMobileIdentity } from "../auth/identity-provider";
import { FormScrollView } from "../ui/form-scroll-view";
import { FormField } from "../ui/form-field";
import { PrimaryButton } from "../ui/primary-button";
import { Screen } from "../ui/screen";
import { ScreenTopBar } from "../ui/screen-top-bar";
import { useIsTablet } from "../ui/tablet-layout";
import { NoticeRow } from "../ui/notice-row";
import { spacing, surfaces } from "../ui/tokens";

const passwordSchema = z
  .object({
    // E20: an empty field says what to do in Spanish, never zod's default.
    currentPassword: z.string().min(1, "Escribe tu contraseña actual."),
    newPassword: z.string().min(8, "Mínimo 8 caracteres."),
    confirmPassword: z.string().min(1, "Repite la contraseña nueva."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

type ChangePasswordScreenProps = {
  fetcher: typeof globalThis.fetch;
  /** The screen it returns to, beside the back disc (rule 1). */
  backLabel?: string;
  onBack: () => void;
  onSaved: () => void;
};

export function ChangePasswordScreen({
  backLabel,
  fetcher,
  onBack,
  onSaved,
}: ChangePasswordScreenProps) {
  const [currentPasswordError, setCurrentPasswordError] = useState<string | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const identity = useOptionalMobileIdentity();
  const tablet = useIsTablet();
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
  } = useForm<PasswordValues>({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onChange",
    resolver: zodResolver(passwordSchema),
  });

  const save = handleSubmit(async (values) => {
    setCurrentPasswordError(undefined);
    setFailed(false);
    try {
      const response = (await changeCurrentAccountPassword(
        {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
        undefined,
        fetcher,
      )) as { status: number; data: unknown };

      if (response.status === 204) {
        await identity?.biometrics.forgetAfterPasswordChange();
        onSaved();
        return;
      }

      const code = (response.data as { code?: string } | null)?.code;
      if (code === "current_password_incorrect") {
        setCurrentPasswordError("La contraseña actual no es correcta.");
        return;
      }
      setFailed(true);
    } catch {
      setFailed(true);
    }
  });

  return (
    <Screen style={styles.screen}>
      <ScreenTopBar
        backLabel={backLabel}
        fullBleed
        onBack={onBack}
        tabletWidth={480}
        title="Cambiar contraseña"
      />
      <FormScrollView contentContainerStyle={styles.form} keyboardVerticalOffset={spacing.xxl}>
        {/* 23T, E-F09: on a tablet of either app, the title's centred 480 pt column. */}
        <View style={tablet && styles.column} testID="change-password-column">
          <View style={styles.card}>
            <Controller
              control={control}
              name="currentPassword"
              render={({ field }) => (
                <FormField
                  autoCapitalize="none"
                  error={currentPasswordError ?? errors.currentPassword?.message}
                  label="Contraseña actual"
                  onBlur={field.onBlur}
                  onChangeText={(value) => {
                    setCurrentPasswordError(undefined);
                    field.onChange(value);
                  }}
                  secureTextEntry
                  value={field.value}
                />
              )}
            />
            <Controller
              control={control}
              name="newPassword"
              render={({ field }) => (
                <FormField
                  autoCapitalize="none"
                  error={errors.newPassword?.message}
                  label="Contraseña nueva"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  secureTextEntry
                  value={field.value}
                />
              )}
            />
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field }) => (
                <FormField
                  autoCapitalize="none"
                  error={errors.confirmPassword?.message}
                  label="Confirmar contraseña"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  secureTextEntry
                  value={field.value}
                />
              )}
            />
            {failed ? (
              <NoticeRow danger message="No pudimos cambiar la contraseña. Inténtalo de nuevo." />
            ) : null}
          </View>
          {/* Walkthrough n.º 6 and 15: the button ends the form, always on. */}
          <View style={styles.end} testID="change-password-form">
            <PrimaryButton
              busy={isSubmitting}
              label="Guardar contraseña"
              onPress={() => void save()}
            />
          </View>
        </View>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The fields together, as wide as the button (C23, 344u).
  card: { ...surfaces.controls, gap: spacing.mdLg },
  column: { alignSelf: "center", maxWidth: 480, width: "100%" },
  // C23: 26 over the button.
  end: { marginTop: 26 },
  form: { paddingBottom: spacing.lg },
  screen: { gap: spacing.md },
});
