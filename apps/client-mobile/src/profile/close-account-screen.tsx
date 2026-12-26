import {
  closeCurrentClientAccount,
  useGetCurrentClientSubscription,
  useGetCurrentPayment,
  useListEvaluations,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import {
  colors,
  FailureBox,
  footerEdges,
  FooterPanel,
  footerScreen,
  FormField,
  FormScrollView,
  Glyph,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  spacing,
  StateScreen,
  surfaces,
  TabletColumns,
  Text,
  TextButton,
  type GlyphName,
  useMobileIdentity,
  useWideScreen,
  RowLines,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { describeAccountClosure } from "./close-account-consequences";
import { CloseAccountLoading } from "./profile-loading";
import { PromotionsConsent } from "./promotions-consent";

export const closedAccountNotice = "Cerramos tu cuenta. Gracias por entrenar con nosotras.";

// Prompt 24 (BE-007 G2–G6): the Client closes their own Account after seeing
// what it does, confirming with the password.
// C24: each consequence as an icon row, its glyph by what it is about.
function consequenceIcon(line: string): GlyphName {
  if (line.startsWith("Cancelamos") || line.startsWith("Sales")) return "calendar";
  if (line.startsWith("Tu plan")) return "card";
  if (line.startsWith("Cerramos")) return "logout";
  if (line.startsWith("Tu correo")) return "mail";
  return "alert";
}

export function CloseAccountScreen() {
  const navigation = useNavigation<{ goBack: () => void }>();
  const identity = useMobileIdentity();
  const wide = useWideScreen();
  const fetcher = useClientFetcher();
  const queryOptions = { fetcher, query: { refetchOnMount: "always" } } as const;
  const bookings = useListUpcomingBookings(queryOptions);
  const evaluations = useListEvaluations({ scope: "upcoming" }, queryOptions);
  const subscription = useGetCurrentClientSubscription(queryOptions);
  const payment = useGetCurrentPayment(queryOptions);
  const [password, setPassword] = useState("");
  const [keepPromotions, setKeepPromotions] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [failed, setFailed] = useState(false);
  const [refused, setRefused] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const header = (
    <>
      <ScreenTopBar
        backLabel="Perfil"
        fullBleed
        onBack={() => navigation.goBack()}
        title="Cerrar mi cuenta"
      />
    </>
  );
  const queries = [bookings, evaluations, subscription, payment];

  if (queries.some((query) => query.isPending)) {
    return (
      <Screen style={styles.screen}>
        {header}
        <CloseAccountLoading />
      </Screen>
    );
  }

  if (
    [bookings, evaluations, subscription].some(
      (query) => query.isError || query.data?.status !== 200,
    ) ||
    payment.isError
  ) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar tu cuenta."
          onRetry={() => queries.forEach((query) => void query.refetch())}
        />
      </Screen>
    );
  }

  const closure = describeAccountClosure({
    bookings: bookings.data?.status === 200 ? bookings.data.data : [],
    evaluations: evaluations.data?.status === 200 ? evaluations.data.data.items : [],
    // No Payment yet answers 404, which is "nothing pending".
    latestPayment: payment.data?.status === 200 ? payment.data.data : null,
    subscription: subscription.data?.status === 200 ? subscription.data.data : { status: "none" },
  });

  if (closure.blocked || refused) {
    return (
      <Screen style={styles.screen}>
        {header}
        <StateScreen
          icon="hourglass"
          layout="result"
          note="Podrás cerrarla cuando el estudio revise tu pago."
          primaryAction={{ label: "Listo", onPress: () => navigation.goBack() }}
          testID="close-account-pending"
          title="Tienes un pago en revisión"
        />
      </Screen>
    );
  }

  async function close() {
    setSubmitting(true);
    setPasswordError(undefined);
    setFailed(false);
    try {
      const response = (await closeCurrentClientAccount(
        { password, keepPromotions },
        undefined,
        fetcher,
      )) as {
        status: number;
        data: unknown;
      };
      if (response.status === 200) {
        await identity.endClosedSession(closedAccountNotice);
        return;
      }
      const code = (response.data as { code?: string } | null)?.code;
      if (code === "current_password_incorrect") {
        setPasswordError("La contraseña no es correcta.");
      } else if (code === "closure_payment_pending") {
        setRefused(true);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
    setSubmitting(false);
  }

  const actions = (
    <>
      {failed ? (
        // C24e: the shared failure box, its alert before the sentence.
        <FailureBox
          message="No pudimos cerrar tu cuenta. Inténtalo de nuevo."
          testID="close-account-failure"
        />
      ) : null}
      {/* FIX-089: destructive is the secondary look, confirmed by the
          password; the field's label says what turns it on (C24). */}
      <PrimaryButton
        busy={submitting}
        disabled={password === ""}
        label="Cerrar mi cuenta"
        onPress={() => void close()}
        testID="close-account-confirm"
        tone="error"
      />
      <TextButton label="Cancelar" onPress={() => navigation.goBack()} />
    </>
  );

  return (
    <Screen edges={footerEdges} style={[styles.screen, footerScreen]}>
      {header}
      <FormScrollView
        contentContainerStyle={styles.content}
        footFade={!wide}
        // 24T: on a tablet the confirmation closes the right column instead.
        footer={wide ? undefined : <FooterPanel look="rounded">{actions}</FooterPanel>}
        keyboardVerticalOffset={spacing.xxl}
        // Its only field ends the form: whole over the keyboard, clear of the fade.
        revealEndWithKeyboard={!wide}
      >
        {/* C24: the lead, the consequences, then the data note, the consent
            and the password on the ground (344u); on a tablet the
            consequences and the confirmation stand side by side. */}
        <TabletColumns
          left={
            <>
              <View style={styles.lead} testID="close-account-lead">
                {/* C24 draws the lead as `titulo-fila`. */}
                <Text variant="titulo-fila">Al cerrar tu cuenta:</Text>
              </View>
              <View style={styles.lines} testID="close-account-lines">
                <RowLines inset={32 + spacing.md}>
                  {closure.lines.map((line) => (
                    <View key={line} style={styles.line}>
                      <View style={styles.disc} testID="close-account-disc">
                        <Glyph
                          color={colors.text}
                          name={consequenceIcon(line)}
                          size={16}
                          strokeWidth={1.6}
                        />
                      </View>
                      <Text style={styles.lineText} variant="cuerpo">
                        {line}
                      </Text>
                    </View>
                  ))}
                </RowLines>
              </View>
            </>
          }
          right={
            <View style={styles.confirm} testID="close-account-confirm-card">
              <Text variant="secundario">
                Borramos tu nombre, correo, teléfono y foto. El estudio conserva tus pagos y tus
                clases sin tus datos, para su contabilidad.
              </Text>
              <PromotionsConsent checked={keepPromotions} onChange={setKeepPromotions} />
              <FormField
                autoCapitalize="none"
                error={passwordError}
                label="Tu contraseña, para confirmar"
                onChangeText={(value) => {
                  setPasswordError(undefined);
                  setPassword(value);
                }}
                secureTextEntry
                value={password}
              />
              {wide ? actions : null}
            </View>
          }
        />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  confirm: { ...surfaces.controls, gap: spacing.sm },
  content: { gap: spacing.smLg, paddingBottom: spacing.lg },
  // Kit `icoDisc` (audit row 28): rosa 100, so the disc shows on the ground.
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 16,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  lead: { ...surfaces.card, paddingVertical: spacing.lg },
  line: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.smLg,
  },
  lineText: { flex: 1, paddingTop: spacing.smd },
  lines: { ...surfaces.card, overflow: "hidden" },
  screen: { gap: spacing.md },
});
