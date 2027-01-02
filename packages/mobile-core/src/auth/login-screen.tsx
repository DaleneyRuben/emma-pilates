import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { z } from "zod";

import { BrandLogoImage } from "./brand-logo-image";
import { TeamAccessBadge } from "./auth-layout";
import { UnconfirmedEmailStrip, usualPasswordHint } from "./unconfirmed-email-strip";
import { emailAutofill } from "./autofill-fields";
import { FooterPrompt, FormAlert, WaitNotice } from "./auth-parts";
import { useCountdown } from "./countdown";
import { BiometricWelcome } from "../ui/biometric-login-button";
import { FormScrollView } from "../ui/form-scroll-view";
import { FormField } from "../ui/form-field";
import { Glyph } from "../ui/glyph";
import { PrimaryButton } from "../ui/primary-button";
import { Screen } from "../ui/screen";
import { useIsTablet, useWideScreen } from "../ui/tablet-layout";
import { TextButton } from "../ui/text-button";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { limitLogin, passwordLineFull } from "./request-limit-copy";

const loginSchema = z.object({
  // The keyboard adds a space after a suggested address (V03-35).
  email: z.string().trim().pipe(z.email("Escribe un correo electrónico válido.")),
  password: z.string().min(1, "Escribe tu contraseña."),
});

/**
 * C01, E-A01: 250 pt on a phone, 200 over the unconfirmed address's taller
 * sheet (C01e2); 340 pt on both tablets (E-A14T, 01T), 380 with no form (01Tf, 01Tw).
 */
const logoWidths = { phone: 250, phoneTall: 200, tablet: 340, tabletAlone: 380 } as const;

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
  { status: "rejected" } | { busy?: true; retryAfterSeconds: number; status: "throttled" };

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
   * refusal for it speaks to who is new and to who had an account (V03-30).
   */
  unconfirmedEmail?: string | null;
  onResendConfirmation?: () => void;
  onSubmit?: (
    values: LoginValues,
  ) => Promise<LoginSubmissionResult | void> | LoginSubmissionResult | void;
};

export function LoginScreen({
  biometricLock,
  initialEmail = "",
  notice = null,
  onForgotPassword,
  onRegister,
  onResendConfirmation,
  onSubmit = () => undefined,
  teamAccess = false,
  unconfirmedEmail = null,
}: LoginScreenProps) {
  // The address the last refusal was for.
  const [rejected, setRejected] = useState<string | null>(null);
  const [unanswered, setUnanswered] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(0);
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
  // The team's sheet is roomy on every tablet (E-A14T); the app has no `WideScreens`.
  const roomy = wide || (tablet && teamAccess);
  const unconfirmed =
    rejected !== null &&
    unconfirmedEmail !== null &&
    onResendConfirmation !== undefined &&
    rejected === unconfirmedEmail.trim().toLowerCase();
  const logoWidth = !tablet
    ? unconfirmed
      ? logoWidths.phoneTall
      : logoWidths.phone
    : teamAccess || biometricLock === undefined
      ? logoWidths.tablet
      : logoWidths.tabletAlone;
  const submitRow = useRef<View>(null);
  const [retryAfterSeconds, startRetryWait] = useCountdown();
  const [waitMessage, setWaitMessage] = useState(limitLogin);
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
  } = useForm<LoginValues>({
    defaultValues: { email: initialEmail, password: "" },
    resolver: zodResolver(loginSchema),
  });
  const submitLogin = handleSubmit(async (values) => {
    setRejected(null);
    setUnanswered(false);
    // Follow-up 340: the password stays as typed, so the phone can offer to
    // save it once she is in.
    let result: Awaited<ReturnType<typeof onSubmit>>;
    try {
      result = await onSubmit(values);
    } catch {
      // 1-28: no answer, or a server failure, ended with nothing said.
      setUnanswered(true);
      return;
    }

    if (result?.status === "rejected") {
      setRejected(values.email.trim().toLowerCase());
    }

    if (result?.status === "throttled") {
      setWaitMessage(result.busy ? passwordLineFull : limitLogin);
      startRetryWait(result.retryAfterSeconds);
    }
  });

  return (
    <Screen decoration="rama" edges={sheetEdges} style={styles.screen}>
      {/* White under the foot of the sheet, so dragging the form up past its
          end never shows the ground beneath it (lower than the sheet's top). */}
      <View pointerEvents="none" style={styles.underlay}>
        {/* C01f: while the phone asks for a face, only the logo on the ground. */}
        {autoPrompting ? null : (
          <View
            // Under the sheet's round corners: a short sheet (01Tw) showed them square.
            style={[
              styles.underlaySheet,
              sheetHeight > 0 && { maxHeight: Math.max(0, sheetHeight - radii.band) },
            ]}
            testID="login-underlay-sheet"
          />
        )}
      </View>
      <FormScrollView
        contentContainerStyle={styles.content}
        fade={false}
        footer={autoPrompting ? null : <SheetTail />}
        revealAboveKeyboard={submitRow}
        testID="login-form"
      >
        {/* Follow-up 288 A, redesign C01h: the logo on the ground fills the top,
            and the form sits in a white sheet anchored to the bottom edge. */}
        <View
          style={[styles.hero, teamAccess && { gap: tablet ? 22 : spacing.lgXl }]}
          testID="login-hero"
        >
          <BrandLogoImage width={logoWidth} />
          {teamAccess ? <TeamAccessBadge /> : null}
        </View>
        {autoPrompting ? null : (
          <View
            style={[
              styles.sheet,
              teamAccess && styles.teamSheet,
              roomy && styles.wideSheet,
              teamAccess && tablet && biometricLock !== undefined && styles.welcomeSheet,
              {
                paddingBottom:
                  (teamAccess && tablet ? 52 : roomy ? spacing.xxxl : spacing.xl) + bottomInset,
              },
            ]}
            onLayout={({ nativeEvent }) => setSheetHeight(nativeEvent.layout.height)}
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
                {rejected === null ? null : unconfirmed ? (
                  <UnconfirmedEmailStrip onResend={onResendConfirmation} />
                ) : (
                  <FormAlert>El correo o la contraseña no son correctos.</FormAlert>
                )}
                {unanswered ? <FormAlert>No pudimos entrar. Revisa tu conexión.</FormAlert> : null}
                {retryAfterSeconds > 0 ? (
                  <WaitNotice
                    message={waitMessage}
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
                      // Follow-up 340: the phone fills and saves the sign-in.
                      {...emailAutofill}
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
                      autoComplete="current-password"
                      error={errors.password?.message}
                      hint={unconfirmed ? usualPasswordHint : undefined}
                      label="Contraseña"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      secureTextEntry
                      testID="login-password"
                      textContentType="password"
                      value={value}
                    />
                  )}
                />
                {/* Board C01 (audit row 34): a 2 pt spacer, so the button stands
                    a full 30 pt under the fields, twice the sheet's gap. */}
                <View style={styles.beforeSubmit} testID="login-before-submit" />
                <View collapsable={false} ref={submitRow} testID="login-submit-row">
                  <PrimaryButton
                    busy={isSubmitting}
                    disabled={retryAfterSeconds > 0}
                    label="Iniciar sesión"
                    onPress={submitLogin}
                    testID="login-submit"
                  />
                </View>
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

/**
 * The sheet's white from the end of the form to the foot of the screen. While
 * the form stands raised for the keyboard, the ground never cuts the sheet in two.
 */
function SheetTail() {
  return (
    <View pointerEvents="none" style={styles.tail} testID="login-sheet-tail">
      <View style={styles.tailSheet} />
    </View>
  );
}

/** The sheet owns the bottom edge, so the Screen keeps only the others. */
const sheetEdges = ["top", "left", "right"] as const;

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  underlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "flex-end" },
  underlaySheet: { backgroundColor: colors.card, height: "25%", maxWidth: 560, width: "100%" },
  // It takes no room of its own: what it draws hangs under it, past any screen's foot.
  tail: { alignItems: "center", height: 0 },
  tailSheet: {
    backgroundColor: colors.card,
    height: 2000,
    maxWidth: 560,
    position: "absolute",
    top: 0,
    width: "100%",
  },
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
    // C01n: the check stands by the first line.
    alignItems: "flex-start",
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
  // Board C01: 4 pt above «¿No tienes una cuenta?».
  register: {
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
  // E-A14.
  teamSheet: { paddingTop: 26 },
  // E-A15T.
  welcomeSheet: { paddingHorizontal: 28, paddingTop: 30 },
  wideSheet: { paddingHorizontal: 36, paddingTop: 34 },
});
