import { useState } from "react";

import { ConfirmationSheet } from "../ui/confirmation-sheet";

/** «¿Cerrar sesión?» under Perfil in both apps, as the confirmation sheet: the question
 * and the outlined Destructivo action, no note (C18l, E-F04, E-F28; follow-up 292). */
export function LogoutConfirmationSheet({
  logout,
  onDismiss,
  visible,
}: {
  logout: () => Promise<void>;
  onDismiss: () => void;
  visible: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await logout();
    } finally {
      setBusy(false);
    }
  };
  return (
    <ConfirmationSheet
      busy={busy}
      confirmLabel="Sí, cerrar sesión"
      confirmTestID="logout-confirm"
      onConfirm={() => void confirm()}
      onDismiss={onDismiss}
      testID="logout-sheet"
      title="¿Cerrar sesión?"
      tone="destructivo"
      visible={visible}
    />
  );
}
