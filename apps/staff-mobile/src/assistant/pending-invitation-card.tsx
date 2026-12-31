import {
  getGetAssistantClientOverviewQueryKey,
  getGetClientEmailDeliveryQueryKey,
  getGetClientInvitationQueryKey,
  getSearchAssistantClientsQueryKey,
  useGetClientEmailDelivery,
  useGetClientInvitation,
  formatListDate,
} from "@pilates/api-contracts";
import {
  colors,
  ConfirmationSheet,
  FormField,
  NoticeRow,
  OutlinedButton,
  radii,
  spacing,
  surfaces,
  Text,
  TextButton,
  useCountdown,
  WaitNotice,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { SoftNote } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import { accountEmailLimitCode, resendLimitNotice } from "./assistant-format";
import { InvitationMenu } from "./invitation-menu";
import { SelfRegisteredNotice } from "./self-registered-notice";
import { StateCard } from "./state-card";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const wrongEmail = "Escribe un correo válido.";

const invitationProblems: Record<string, string> = {
  email_in_use: "Este correo ya pertenece a otra cuenta.",
  // The address is all these requests carry.
  invalid_request: wrongEmail,
  invitation_has_activity: "Ya tiene pagos o reservas.",
};

// Walkthrough finding 95: a lapsed link «venció»; «Reenviar enlace» stays.
const activationNote = (expiresAt: string | null | undefined): string | undefined => {
  if (!expiresAt) return undefined;
  const verb = new Date(expiresAt).getTime() <= Date.now() ? "venció" : "vence";
  return `El enlace ${verb} el ${formatListDate(expiresAt)}`;
};

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** S06's invitation card, above the plan while the Account is pending. */
export function PendingInvitationCard({
  clientId,
  clientEmail,
  clientName,
  onCancelled,
  reopened = false,
}: {
  clientId: string;
  clientEmail: string;
  clientName: string;
  onCancelled: () => void;
  /** S05 reopened this pending invitation with the same email. */
  reopened?: boolean;
}) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const invitation = useGetClientInvitation(clientId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // Audit V09-3: an address that does not exist gets no link, whoever resends
  // it. Unread, the account stays «pendiente».
  const delivery = useGetClientEmailDelivery(clientId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const bounced =
    delivery.data?.status === 200 && delivery.data.data.bounced ? delivery.data.data : null;
  const [editingEmail, setEditingEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showReopened, setShowReopened] = useState(reopened);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [accountLimited, setAccountLimited] = useState(false);
  const [waitSeconds, startWait] = useCountdown();
  const accountWaiting = accountLimited && waitSeconds > 0;

  // The generated read only types its 200; a problem arrives as data too.
  const answer = invitation.data as { status: number; data: unknown } | undefined;
  if (answer !== undefined && answer.status !== 200) {
    const code = (answer.data as { code?: unknown } | null)?.code;
    // MOB-027: she registered herself, so S05's verification offer applies.
    return code === "client_verification_pending" ? (
      <View style={styles.pendingCard} testID="pending-card">
        <SelfRegisteredNotice clientId={clientId} email={clientEmail} surface="card" />
      </View>
    ) : null;
  }
  if (invitation.data?.status !== 200) return null;
  const pending = invitation.data.data;

  // On a tablet the search stands beside her file, with her name and address.
  const refreshSearch = () =>
    queryClient.invalidateQueries({ queryKey: getSearchAssistantClientsQueryKey() });
  const refresh = () =>
    Promise.all([
      refreshSearch(),
      queryClient.invalidateQueries({
        queryKey: getGetClientInvitationQueryKey(clientId),
      }),
      queryClient.invalidateQueries({
        queryKey: getGetClientEmailDeliveryQueryKey(clientId),
      }),
      queryClient.invalidateQueries({
        queryKey: getGetAssistantClientOverviewQueryKey(clientId),
      }),
    ]);

  const run = async (work: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setFailure(null);
    setNotice(null);
    setShowReopened(false);
    setAccountLimited(false);
    try {
      await work();
    } catch (error) {
      const problem = error instanceof AssistantApiError ? error : null;
      if (problem?.code === accountEmailLimitCode) {
        startWait(problem.retryAfterSeconds);
        setAccountLimited(true);
        return;
      }
      if (problem?.code === "email_throttled") {
        // S06 «Reenvío limitado»: the clock notice replaces a failure line.
        startWait(problem.retryAfterSeconds);
        return;
      }
      setFailure((problem?.code ? invitationProblems[problem.code] : undefined) ?? fallback);
    } finally {
      setBusy(false);
    }
  };

  const resend = () =>
    run(async () => {
      await api.resendInvitation(clientId);
      await refresh();
      setNotice("Enviamos un nuevo enlace de activación.");
    }, "No pudimos reenviar el enlace. Inténtalo de nuevo.");

  const changeEmail = () => {
    if (!emailPattern.test(email.trim())) {
      setFailure(wrongEmail);
      return Promise.resolve();
    }
    return run(async () => {
      await api.correctInvitationEmail(clientId, email.trim());
      await refresh();
      setEditingEmail(false);
      setNotice("Enviamos el enlace de activación al nuevo correo.");
    }, "No pudimos cambiar el correo. Inténtalo de nuevo.");
  };

  const cancel = () =>
    run(async () => {
      await api.cancelInvitation(clientId);
      setConfirmingCancel(false);
      void refreshSearch();
      onCancelled();
    }, "No pudimos cancelar la invitación. Inténtalo de nuevo.");

  const more = (
    <Pressable
      accessibilityLabel="Más opciones de la invitación"
      accessibilityRole="button"
      hitSlop={spacing.sm}
      onPress={() => setMenuOpen(true)}
      style={styles.more}
      testID="pending-card-more"
    >
      <Text variant="boton">⋯</Text>
    </Pressable>
  );

  const failureRow =
    failure === null ? null : (
      <View accessibilityLabel={failure} accessibilityRole="alert">
        <NoticeRow bordered danger message={failure} />
      </View>
    );

  return (
    <View style={styles.block}>
      <StateCard
        fields={editingEmail}
        icon={bounced === null ? "clock" : "alert"}
        note={
          bounced === null
            ? activationNote(pending.activationExpiresAt)
            : `${bounced.email} no existe. Confírmalo con ${firstName(clientName)}.`
        }
        testID="pending-card"
        title={bounced === null ? "Cuenta pendiente de activación" : "El correo rebotó"}
        trailing={more}
      >
        {showReopened && bounced === null ? (
          <SoftNote
            onCard
            icon="check"
            message="Ya estaba pendiente: le enviamos un enlace nuevo."
          />
        ) : null}
        {notice !== null && bounced === null ? (
          <SoftNote icon="check" message={notice} onCard />
        ) : null}
        {confirmingCancel ? null : failureRow}
        {waitSeconds > 0 ? (
          <WaitNotice
            {...resendLimitNotice(accountLimited)}
            remainingSeconds={waitSeconds}
            surface="card"
          />
        ) : null}
        {editingEmail ? (
          <>
            <FormField
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              label="Nuevo correo"
              onChangeText={setEmail}
              value={email}
            />
            {/* «Reservar clase» stays the screen's one solid button (FIX-089). */}
            <OutlinedButton
              busy={busy}
              disabled={accountWaiting}
              label="Guardar correo"
              onPress={() => void changeEmail()}
            />
            <TextButton
              label="Cancelar"
              onPress={() => {
                setEditingEmail(false);
                setFailure(null);
              }}
            />
          </>
        ) : null}
      </StateCard>
      {editingEmail ? null : bounced !== null ? (
        <OutlinedButton
          disabled={busy}
          label="Cambiar correo"
          onPress={() => setEditingEmail(true)}
        />
      ) : (
        <OutlinedButton
          busy={busy && !confirmingCancel}
          disabled={busy || waitSeconds > 0}
          label="Reenviar enlace"
          onPress={() => void resend()}
        />
      )}
      <InvitationMenu
        cancellable={pending.cancellable}
        firstName={firstName(clientName)}
        onCancel={() => {
          setMenuOpen(false);
          setFailure(null);
          setConfirmingCancel(true);
        }}
        onChangeEmail={() => {
          setMenuOpen(false);
          setEditingEmail(true);
        }}
        onClose={() => setMenuOpen(false)}
        visible={menuOpen}
      />
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Sí, cancelar invitación"
        note="Se anularán los enlaces enviados, se liberará el correo y la cuenta pendiente desaparecerá."
        onConfirm={() => void cancel()}
        onDismiss={() => {
          setConfirmingCancel(false);
          setFailure(null);
        }}
        testID="cancel-invitation-sheet"
        title={`¿Cancelar la invitación de ${clientName}?`}
        visible={confirmingCancel}
      >
        {failureRow}
      </ConfirmationSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.smLg },
  // E-C12: the menu's way in, a 40 pt circle ringed in 400.
  more: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  pendingCard: surfaces.controls,
});
