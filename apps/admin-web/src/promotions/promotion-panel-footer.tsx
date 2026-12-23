import { SidePanelFooter } from "../components/panel/side-panel";
import { Button } from "../components/ui/button";

/**
 * AW18 footer (follow-up 39 §3). A private draft, or a published Promotion
 * whose image is about to change, offers «Guardar borrador» and «Publicar»,
 * which says what is missing (345). A published Promotion keeps «Guardar
 * cambios» and «Dejar de publicar». One solid button per view.
 */
/** The footer button whose request is in flight spins (follow-up 93). */
export type FooterAction = "draft" | "changes" | "publish" | "unpublish";

export function PromotionPanelFooter({
  published,
  pending,
  sending,
  editing,
  onSaveDraft,
  onPublish,
  onSaveChanges,
  onUnpublish,
  onDelete,
}: {
  published: boolean;
  pending: boolean;
  sending: FooterAction | null;
  /** An existing Promotion can also be deleted. */
  editing: boolean;
  onSaveDraft: () => void;
  onPublish: () => void;
  onSaveChanges: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}) {
  return (
    <SidePanelFooter>
      {published ? (
        <>
          <Button
            type="submit"
            disabled={pending}
            busy={sending === "changes"}
            onClick={(event) => {
              event.preventDefault();
              onSaveChanges();
            }}
          >
            Guardar cambios
          </Button>
          <Button
            variant="secondary"
            disabled={pending}
            busy={sending === "unpublish"}
            onClick={onUnpublish}
          >
            Dejar de publicar
          </Button>
        </>
      ) : (
        <>
          <Button
            type="submit"
            variant="secondary"
            disabled={pending}
            busy={sending === "draft"}
            onClick={(event) => {
              event.preventDefault();
              onSaveDraft();
            }}
          >
            Guardar borrador
          </Button>
          <Button
            disabled={pending}
            busy={sending === "publish"}
            onClick={onPublish}
          >
            Publicar
          </Button>
        </>
      )}
      {editing ? (
        <Button variant="destructive" disabled={pending} onClick={onDelete}>
          Eliminar promoción
        </Button>
      ) : null}
    </SidePanelFooter>
  );
}
