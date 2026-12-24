import { zodResolver } from "@hookform/resolvers/zod";
import { newPasswordAutofill } from "./autofill-fields";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import type { AuthenticationLinkIntent } from "../ingress/verified-link";
import { LoadingState } from "../ui/loading-state";
import { Bone } from "../ui/skeleton";
import { BoneButton } from "../ui/skeleton-pieces";
import { Text } from "../ui/text";
import { FormField } from "../ui/form-field";
import { PrimaryButton } from "../ui/primary-button";
import { TextButton } from "../ui/text-button";
import { radii, spacing } from "../ui/tokens";
import { AuthenticationScreen, authStyles } from "./auth-layout";
import { FormAlert } from "./auth-parts";
import { type AuthenticationApi, linkRefused, mayHaveBeenDone } from "./authentication-api";

type LinkState = "activated" | "current" | "expired" | "loading" | "removed" | "unchecked";

const passwordSchema = z
  .object({
    password: z.string().min(8, "Mínimo 8 caracteres."),
    confirmation: z.string().min(1, "Repite la contraseña."),
  })
  .refine((values) => values.password === values.confirmation, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmation"],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

const skeletonStyles = StyleSheet.create({
  area: { marginTop: spacing.smd },
  stack: { gap: spacing.mdLg },
});

/** C21a / E-A06a: the password form's shape while the link is checked. */
function LinkCheckSkeleton() {
  return (
    <View style={skeletonStyles.area}>
      <LoadingState label="Cargando">
        <View style={skeletonStyles.stack}>
          {[130, 150].map((labelWidth) => (
            <View key={labelWidth} style={skeletonStyles.stack} testID="skeleton-field">
              <Bone height={14} width={labelWidth} />
              <Bone height={52} radius={radii.cell} width="100%" />
            </View>
          ))}
          <BoneButton />
        </View>
      </LoadingState>
    </View>
  );
}

// The Client app sends people to the studio; the Staff app to administración.
// 21/S19: an expired, used, or removed link draws the Palo de rosa clock.
const deadLinkBadge = { icon: "clock", tone: "primary" } as const;

const uncheckedBadge = { icon: "mail", tone: "primary" } as const;

const deadLinkCopy = {
  client: {
    expired: "Pide al estudio una invitación nueva.",
    removed: "Pasaron 30 días sin activarla. Pide al estudio una nueva.",
  },
  staff: {
    expired: "Pide a administración una invitación nueva.",
    removed: "Pasaron 30 días. Pide a administración una invitación nueva.",
  },
} as const;

/** 21 and S19: the page an activation or recovery link opens, without a session. */
export function PasswordLinkScreen({
  api,
  audience,
  intent,
  onLogin,
  onRecovered,
  onRequestRecovery,
}: {
  api: AuthenticationApi;
  audience: "client" | "staff";
  intent: AuthenticationLinkIntent;
  onLogin: () => void;
  onRecovered: (credential: string) => Promise<void> | void;
  onRequestRecovery: () => void;
}) {
  const activation = intent.type === "activate-account";
  const [state, setState] = useState<LinkState>("loading");
  // A link opened again is checked again from «Comprobando enlace».
  const [checkedIntent, setCheckedIntent] = useState(intent);
  // A save whose answer was lost may have activated the account already.
  const [lostSave, setLostSave] = useState(false);
  if (checkedIntent !== intent) {
    setCheckedIntent(intent);
    setState("loading");
    setLostSave(false);
  }
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
  } = useForm<PasswordValues>({
    defaultValues: { confirmation: "", password: "" },
    mode: "onChange",
    resolver: zodResolver(passwordSchema),
  });

  // FIX-090: the link is checked on every open (each one is a new intent)
  // and whenever the app returns to the front, so a link used meanwhile says
  // so before she types a password, not after.
  useEffect(() => {
    let active = true;
    const expectedPurpose = activation ? "activation" : "password_recovery";

    const inspect = () =>
      void api
        .inspectLink(intent.token)
        .then((result) => {
          if (!active) return;
          if (result.purpose !== undefined && result.purpose !== expectedPurpose) {
            setState("expired");
            return;
          }
          setState((shown) =>
            shown === "activated"
              ? shown
              : result.status === "current" || result.status === "removed"
                ? result.status
                : "expired",
          );
        })
        .catch((error: unknown) => {
          // 1-57: no answer says nothing of the link. A failed re-check (no
          // network on return) keeps what she already saw.
          const unread = linkRefused(error) ? "expired" : "unchecked";
          if (active) setState((shown) => (shown === "loading" ? unread : shown));
        });

    inspect();
    const foreground = AppState.addEventListener?.("change", (appState) => {
      if (appState === "active") inspect();
    });

    return () => {
      active = false;
      foreground?.remove();
    };
  }, [activation, api, attempt, intent]);

  const submit = handleSubmit(async ({ password }) => {
    setFailed(false);

    try {
      if (activation) {
        const result = await api.activateAccount({ password, token: intent.token });
        setState(result.status === "activated" ? "activated" : "expired");
        return;
      }

      const result = await api.completePasswordRecovery({
        password,
        token: intent.token,
      });

      if (result.status === "recovered" && result.credential !== undefined) {
        await onRecovered(result.credential);
        return;
      }
      setState("expired");
    } catch (error) {
      if (mayHaveBeenDone(error)) setLostSave(true);
      setFailed(true);
    }
  });

  if (state === "loading") {
    return (
      <AuthenticationScreen staff={audience === "staff"} title="Comprobando enlace">
        <LinkCheckSkeleton />
      </AuthenticationScreen>
    );
  }

  const staff = audience === "staff";
  const text = staff ? authStyles.centered : undefined;
  const toLogin = <PrimaryButton label="Ir a iniciar sesión" onPress={onLogin} />;

  if (state === "activated") {
    return (
      <AuthenticationScreen
        actions={toLogin}
        badge={{ icon: "check", tone: "success" }}
        staff={staff}
        title="Tu cuenta está activa"
      >
        <Text variant="cuerpo" style={text}>
          Tu correo quedó verificado.
        </Text>
      </AuthenticationScreen>
    );
  }

  // 1-57: C01k2's words, as when the registration link gets no answer.
  if (state === "unchecked") {
    return (
      <AuthenticationScreen
        actions={
          <>
            <PrimaryButton
              label="Reintentar"
              onPress={() => {
                setState("loading");
                setAttempt((current) => current + 1);
              }}
            />
            <TextButton
              label="Ir a iniciar sesión"
              onPress={onLogin}
              style={staff ? undefined : authStyles.link}
            />
          </>
        }
        badge={uncheckedBadge}
        brand={staff}
        staff={staff}
        title="No pudimos verificar tu enlace"
      >
        <Text variant="cuerpo" style={text}>
          Revisa tu conexión.
        </Text>
      </AuthenticationScreen>
    );
  }

  // C01k3's title: her first try may have activated it, so she can sign in.
  if (state === "expired" && activation && lostSave) {
    return (
      <AuthenticationScreen
        actions={toLogin}
        badge={uncheckedBadge}
        brand={staff}
        staff={staff}
        title="Enlace ya utilizado"
      />
    );
  }

  if (state === "removed") {
    return (
      <AuthenticationScreen
        actions={toLogin}
        badge={deadLinkBadge}
        brand={staff}
        staff={staff}
        title="Esta invitación ya no está activa"
      >
        <Text variant="cuerpo" style={text}>
          {deadLinkCopy[audience].removed}
        </Text>
      </AuthenticationScreen>
    );
  }

  // C21e: an expired reset link is its title and two ways on; E-A09 keeps the disc.
  if (state === "expired" && !activation) {
    return (
      <AuthenticationScreen
        actions={
          <>
            <PrimaryButton label="Pedir un enlace nuevo" onPress={onRequestRecovery} />
            <TextButton
              label="Ir a iniciar sesión"
              onPress={onLogin}
              style={staff ? undefined : authStyles.link}
            />
          </>
        }
        badge={staff ? deadLinkBadge : undefined}
        brand={staff}
        staff={staff}
        title="Este enlace ya no es válido"
      />
    );
  }

  if (state === "expired") {
    return (
      <AuthenticationScreen
        actions={toLogin}
        badge={deadLinkBadge}
        brand={staff}
        staff={staff}
        title="Este enlace ya no es válido"
      >
        <Text variant="cuerpo" style={text}>
          {deadLinkCopy[audience].expired}
        </Text>
      </AuthenticationScreen>
    );
  }

  // Walkthrough n.º 6 and 15: the button ends the form (under the card, or in
  // it on E-A06) and is always on; a tap marks what is missing.
  const save = (
    <PrimaryButton
      busy={isSubmitting}
      label={activation ? "Activar cuenta" : "Guardar contraseña"}
      onPress={submit}
    />
  );

  return (
    <AuthenticationScreen
      actions={save}
      eyebrow={activation ? "Activar cuenta" : "Restablecer contraseña"}
      form
      staff={staff}
      title={activation ? "Crea tu contraseña" : "Crea una contraseña nueva"}
    >
      {failed ? (
        <FormAlert surface={staff ? "sheet" : "ground"}>
          No pudimos guardar la contraseña. Inténtalo de nuevo.
        </FormAlert>
      ) : null}
      <Controller
        control={control}
        name="password"
        render={({ field: { onBlur, onChange, value } }) => (
          <FormField
            {...newPasswordAutofill}
            error={errors.password?.message}
            label="Contraseña nueva"
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Mínimo 8 caracteres"
            secureTextEntry
            value={value}
          />
        )}
      />
      <Controller
        control={control}
        name="confirmation"
        render={({ field: { onBlur, onChange, value } }) => (
          <FormField
            {...newPasswordAutofill}
            error={errors.confirmation?.message}
            label="Confirmar contraseña"
            onBlur={onBlur}
            onChangeText={onChange}
            secureTextEntry
            value={value}
          />
        )}
      />
    </AuthenticationScreen>
  );
}
