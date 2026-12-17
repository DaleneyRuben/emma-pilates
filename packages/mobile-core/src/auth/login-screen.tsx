import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { z } from "zod";

import { BrandLogoImage } from "./brand-logo-image";
import { TeamAccessBadge } from "./auth-layout";
import { UnconfirmedEmailCard } from "./unconfirmed-email-card";
import { useOptionalMobileIdentity } from "./identity-provider";
import { FooterPrompt, FormAlert, WaitNotice } from "./auth-parts";
import { useCountdown } from "./countdown";
import { BiometricWelcome } from "../ui/biometric-login-button";
import { FormScrollView } from "../ui/form-scroll-view";
import { FormField } from "../ui/form-field";
import { Glyph } from "../ui/glyph";
import { PrimaryButton } from "../ui/primary-button";
import { Screen } from "../ui/screen";
import { tabletPageMargin, useIsTablet, useWideScreen } from "../ui/tablet-layout";
import { TextButton } from "../ui/text-button";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { limitLogin } from "./request-limit-copy";

const loginSchema = z.object({
  email: z.email("Escribe un correo electrónico válido."),
  password: z.string().min(1, "Escribe tu contraseña."),
});

/** C01, E-A01: 250 pt on a phone; E-A14T 340 pt for the team's tablet, 01T 380 pt for the client's. */
const logoWidths = { phone: 250, teamTablet: 340, clientTablet: 380 } as const;

export type LoginValues = z.infer<typeof loginSchema>;

/** Set while a biometric key waits on this phone (ADR-0112). */
export type BiometricLock = {
  /** The launch's first look: the prompt opens by itself over the bare logo. */
  autoPrompt: boolean;
  error: string | null;
  onUnlock: () => Promise<void> | void;
  onUseAnotherAccount: () => Promise<void> | void;
};

export type LoginSubmissionResult =
  { status: "rejected" } | { retryAfterSeconds: number; status: "throttled" };

type LoginScreenProps = {
  /** A one-time message, such as the one left by closing the Account. */
  notice?: string | null;
  /** The address to start with, such as the one just confirmed elsewhere (C01c2). */
  initialEmail?: string;
  /** Set while a biometric key waits: the sheet greets instead of the form. */
  biometricLock?: BiometricLock;
  onForgotPassword?: () => void;
  onRegister?: () => void;
  /** The Staff app marks its Login as the team's entrance (S01). */
  teamAccess?: boolean;
  /**
   * The address this phone registered and has not confirmed (n.º 4): a
   * refusal for it says so, with «Reenviar correo», instead of the generic one.
   */
  unconfirmedEmail?: string | null;
  onResendConfirmation?: () => void;
  onSubmit?: (
    values: LoginValues,
  ) => Promise<LoginSubmissionResult | void> | LoginSubmissionResult | void;
  /**
   * Walkthrough n.º 5 (C01q, C01r): the system may fill and save the password
   * only on a phone without Face ID or a fingerprint; elsewhere the app's own
   * biometric offer is the only one. Read from the identity when omitted.
   */
  passwordAutofill?: boolean;
};

// No autofill, no «Save password?»: email and password fields alike.
const autofillOff = {
  autoComplete: "off",
  importantForAutofill: "no",
  textContentType: "none",
} as const;

export function LoginScreen({
  biometricLock,
  initialEmail = "",
  notice = null,
  onForgotPassword,
  onRegister,
  onResendConfirmation,
  onSubmit = () => undefined,
  passwordAutofill,
  teamAccess = false,
  unconfirmedEmail = null,
}: LoginScreenProps) {
  // The address the last refusal was for.
  const [rejected, setRejected] = useState<string | null>(null);
  // AFT-047: the password's length while it is emptied for signing in.
  const [maskedLength, setMaskedLength] = useState<number | undefined>(undefined);
  const biometricsAvailable = useOptionalMobileIdentity()?.biometrics.available === true;
  const autofill = passwordAutofill ?? !biometricsAvailable;
  // Until the launch's own prompt answers, only the logo shows (canvas Main, iOS-1).
  const [autoPrompting, setAutoPrompting] = useState(biometricLock?.autoPrompt === true);
  // A development build mounts effects twice; the phone takes one prompt at a time.
  const prompted = useRef(false);
  const promptOnce = useEffectEvent(() => {
    if (biometricLock?.autoPrompt !== true || prompted.current) return;
    prompted.current = true;
    void Promise.resolve(biometricLock.onUnlock()).finally(() => setAutoPrompting(false));
  });
  useEffect(() => {
    promptOnce();
  }, []);
  // Follow-up 289 (`01T`): the tablet sheet pads 32 pt over and 40 pt beside its form.
  const wide = useWideScreen();
  // The sheet reaches the bottom edge and keeps the home indicator clear itself.
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const tablet = useIsTablet();
  const logoWidth = !tablet
    ? logoWidths.phone
    : teamAccess
      ? logoWidths.teamTablet
      : logoWidths.clientTablet;
  const [retryAfterSeconds, startRetryWait] = useCountdown();
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    setValue,
  } = useForm<LoginValues>({
    defaultValues: { email: initialEmail, password: "" },
    resolver: zodResolver(loginSchema),
  });
  const submitLogin = handleSubmit(async (values) => {
    setRejected(null);
    // Testing session (#5, iOS 26): iOS offers «Save Password?» when a filled
    // password field leaves the screen after a sign-in, so where biometrics
    // are the offer the field is emptied now and refilled only if refused.
    // Owner (AFT-047): meanwhile it shows as many dots, so it never looks erased.
    const restore = () => {
      setValue("password", values.password);
      setMaskedLength(undefined);
    };
    if (!autofill) {
      setMaskedLength(values.password.length);
      setValue("password", "");
    }
    let result: LoginSubmissionResult | void;
    try {
      result = await onSubmit(values);
    } catch (error) {
      if (!autofill) restore();
      throw error;
    }
    if (!autofill && result !== undefined) restore();

    if (result?.status === "rejected") {
      setRejected(values.email.trim().toLowerCase());
    }

    if (result?.status === "throttled") {
      startRetryWait(result.retryAfterSeconds);
    }
  });

  return (
    <Screen decoration="rama" edges={sheetEdges} style={styles.screen}>
      {/* White under the foot of the sheet, so dragging the form up past its
          end never shows the ground beneath it (lower than the sheet's top). */}
      <View pointerEvents="none" style={styles.underlay}>
        <View style={styles.underlaySheet} />
      </View>
      <FormScrollView contentContainerStyle={styles.content}>
        {/* Follow-up 288 A, redesign C01h: the logo on the ground fills the top,
            and the form sits in a white sheet anchored to the bottom edge. */}
        <View style={styles.hero} testID="login-hero">
          <BrandLogoImage width={logoWidth} />
          {teamAccess ? <TeamAccessBadge /> : null}
        </View>
        {autoPrompting ? null : (
          <View
            style={[
              styles.sheet,
              wide && styles.wideSheet,
              { paddingBottom: (wide ? spacing.xxxl : spacing.xl) + bottomInset },
            ]}
            testID="login-sheet"
          >
            {notice === null ? null : (
              <View accessibilityRole="summary" style={styles.notice} testID="login-notice">
                <Glyph color={colors.text} name="check" size={18} strokeWidth={1.7} />
                <Text style={styles.noticeText} variant="cuerpo">
                  {notice}
                </Text>
              </View>
            )}
            {biometricLock === undefined ? (
              <>
                {rejected === null ? null : unconfirmedEmail !== null &&
                  onResendConfirmation !== undefined &&
                  rejected === unconfirmedEmail.trim().toLowerCase() ? (
                  <UnconfirmedEmailCard email={unconfirmedEmail} onResend={onResendConfirmation} />
                ) : (
                  <FormAlert surface="sheet">El correo o la contraseña no son correctos.</FormAlert>
                )}
                {retryAfterSeconds > 0 ? (
                  <WaitNotice
                    message={limitLogin}
                    remainingSeconds={retryAfterSeconds}
                    surface="sheet"
                    waitLabel="Podrás intentarlo en"
                  />
                ) : null}
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onBlur, onChange, value } }) => (
                    <FormField
                      autoCapitalize="none"
                      {...(autofill ? { autoComplete: "email" as const } : autofillOff)}
                      error={errors.email?.message}
                      keyboardType="email-address"
                      label="Correo electrónico"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      testID="login-email"
                      value={value}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onBlur, onChange, value } }) => (
                    <FormField
                      {...(autofill ? { autoComplete: "current-password" as const } : autofillOff)}
                      error={errors.password?.message}
                      label="Contraseña"
                      // Third review of PR #458: only while signing in, so a sign-in
                      // that answers but leaves her here frees the field.
                      maskedLength={isSubmitting ? maskedLength : undefined}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      secureTextEntry
                      testID="login-password"
                      value={value}
                    />
                  )}
                />
                {/* Board C01 (audit row 34): a 2 pt spacer, so the button stands
                    a full 30 pt under the fields, twice the sheet's gap. */}
                <View style={styles.beforeSubmit} testID="login-before-submit" />
                <PrimaryButton
                  busy={isSubmitting}
                  disabled={retryAfterSeconds > 0}
                  label="Iniciar sesión"
                  onPress={submitLogin}
                  testID="login-submit"
                />
                {onForgotPassword === undefined ? null : (
                  <TextButton
                    label="¿Olvidaste tu contraseña?"
                    onPress={onForgotPassword}
                    testID="login-forgot-password"
                  />
                )}
                {onRegister === undefined ? null : (
                  <View style={styles.register} testID="login-register">
                    <FooterPrompt
                      action="Regístrate"
                      onPress={onRegister}
                      prompt="¿No tienes una cuenta?"
                    />
                  </View>
                )}
              </>
            ) : (
              <BiometricWelcome
                error={biometricLock.error}
                onUnlock={biometricLock.onUnlock}
                onUseAnotherAccount={biometricLock.onUseAnotherAccount}
              />
            )}
          </View>
        )}
      </FormScrollView>
    </Screen>
  );
}

/** The sheet owns the bottom edge, so the Screen keeps only the others. */
const sheetEdges = ["top", "left", "right"] as const;

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  underlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "flex-end" },
  underlaySheet: { backgroundColor: colors.card, height: "25%", maxWidth: 560, width: "100%" },
  // Redesign C01h: the logo stands on the screen's ground, with its blobs and branch.
  hero: {
    alignItems: "center",
    flexGrow: 1,
    gap: spacing.md,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  // C01n, C01c2: the soft aviso on the white sheet, an ink check and ink words.
  notice: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.borderSoft,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  noticeText: { flex: 1 },
  beforeSubmit: { height: 2 },
  // Board C01: a rosa 100 hairline 4 pt above «¿No tienes una cuenta?».
  register: {
    borderTopColor: colors.divider,
    borderTopWidth: 1,
    paddingTop: spacing.xs,
  },
  screen: { backgroundColor: colors.background, padding: 0 },
  // A phone-width sheet, centred on a tablet instead of stretched.
  sheet: {
    ...shadows.sheet,
    alignSelf: "center",
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    gap: spacing.mdLg,
    maxWidth: 560,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.xl,
    width: "100%",
  },
  wideSheet: { paddingHorizontal: tabletPageMargin, paddingTop: spacing.xxl },
});
