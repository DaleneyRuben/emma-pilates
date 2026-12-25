import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PageNotice } from "../../components/page/page-notice";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { ChangePasswordPanel } from "./change-password-panel";
import { useLogout } from "./use-logout";

type Opened = "password" | "logout" | "saved" | null;

/**
 * AW33's two actions, from the account menu or from «Más»: the password
 * panel, whose success is told over the page, and «¿Cerrar sesión?».
 */
export function useAccountDialogs(): {
  changePassword: () => void;
  askLogout: () => void;
  dialogs: ReactNode;
} {
  const [opened, setOpened] = useState<Opened>(null);
  const { logout, failed, pending, forget } = useLogout();
  const close = (open: boolean) => {
    if (!open) setOpened(null);
  };

  return {
    changePassword: () => setOpened("password"),
    askLogout: () => {
      forget();
      setOpened("logout");
    },
    dialogs: (
      <>
        <ChangePasswordPanel
          open={opened === "password"}
          onOpenChange={close}
          onSaved={() => setOpened("saved")}
        />
        <ConfirmDialog
          open={opened === "logout"}
          onOpenChange={close}
          title="¿Cerrar sesión?"
          confirmLabel="Cerrar sesión"
          busy={pending}
          onConfirm={() => void logout()}
        >
          <p>Se descartará cualquier panel sin guardar.</p>
          {failed ? (
            <InlineError>
              No pudimos cerrar la sesión. Inténtalo de nuevo.
            </InlineError>
          ) : null}
        </ConfirmDialog>
        {opened === "saved"
          ? // Out of the side menu, whose own layer the page covers.
            createPortal(
              <PageNotice>
                Tu contraseña se actualizó. Cerramos tus otras sesiones
                abiertas.
              </PageNotice>,
              document.body,
            )
          : null}
      </>
    ),
  };
}
