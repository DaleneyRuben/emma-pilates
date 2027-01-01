import {
  cancelCurrentAccountEmailChange,
  getGetCurrentAccountEmailChangeQueryKey,
  resendCurrentAccountEmailChange,
  useGetCurrentAccountEmailChange,
} from "@pilates/api-contracts";
import { colors, NoticeRow, radii, spacing, Text, TextButton } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";

// IDN-008 on Client 22: the pending email change with its resend and cancel;
// the current address stays the login until the link in the new mailbox is
// opened (proposal E2, E6).
export function EmailChangeSection() {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const state = useGetCurrentAccountEmailChange({ fetcher });
  const [notice, setNotice] = useState<{ failed: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = state.data?.status === 200 ? (state.data.data.pending ?? null) : null;

  if (pending === null) return null;

  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: getGetCurrentAccountEmailChangeQueryKey(),
    });

  const resend = async () => {
    setBusy(true);
    setNotice(null);
    // 1-58: a request that never arrives fails like a refused one (C22p3, C22p4).
    const response = await resendCurrentAccountEmailChange(undefined, fetcher).catch(() => null);
    setBusy(false);
    setNotice(
      response?.status === 202
        ? { failed: false, text: "Te enviamos otro enlace." }
        : { failed: true, text: "No pudimos reenviar el correo. Inténtalo de nuevo." },
    );
  };

  const cancel = async () => {
    setBusy(true);
    setNotice(null);
    const response = await cancelCurrentAccountEmailChange(undefined, fetcher).catch(() => null);
    setBusy(false);
    if (response?.status !== 204) {
      setNotice({ failed: true, text: "No pudimos cancelar el cambio. Inténtalo de nuevo." });
      return;
    }
    await refresh();
  };

  return (
    <View accessibilityLabel="Cambio de correo pendiente" style={styles.card}>
      <Text variant="titulo-fila">Revisa tu correo nuevo</Text>
      {/* Round 2 (C22p): the link and when it expires, nothing more. */}
      <Text variant="cuerpo">{`Te enviamos un enlace a ${pending.email}. Vence en 24 horas.`}</Text>
      {/* C22p3: over the actions, as every failure (rule R07). */}
      {notice?.failed === true ? <NoticeRow danger message={notice.text} /> : null}
      <View style={styles.actions}>
        <TextButton
          disabled={busy}
          label="Reenviar correo"
          onPress={() => void resend()}
          style={styles.link}
        />
        <TextButton
          disabled={busy}
          label="Cancelar cambio"
          onPress={() => void cancel()}
          style={styles.link}
        />
      </View>
      {/* E21: a success is a quiet line under them. */}
      {notice === null || notice.failed ? null : <Text variant="secundario">{notice.text}</Text>}
    </View>
  );
}

// Normalized like the API does, so an unchanged address never sends a request.
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const styles = StyleSheet.create({
  actions: {
    columnGap: spacing.xlSm,
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: -spacing.xs,
  },
  // C22b: the pending change on the Marfil inset inside the fields' card.
  card: {
    backgroundColor: colors.background,
    borderColor: colors.borderSoft,
    borderRadius: radii.cell,
    borderWidth: 1,
    gap: spacing.smd,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  link: { minHeight: 44, paddingHorizontal: 0 },
});
