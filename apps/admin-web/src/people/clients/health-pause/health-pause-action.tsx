import { useState } from "react";
import { ActionButton } from "../../../components/panel/action-rows";
import { CirclePause } from "../../../components/ui/icons";
import { HealthPauseDialog } from "./health-pause-dialog";

/** «Pausa por salud», the first of her actions (347). */
export function HealthPauseAction({
  clientId,
  clientName,
  onSaved,
}: {
  clientId: string;
  clientName: string;
  onSaved: (notified: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <ActionButton
      label="Pausa por salud"
      icon={CirclePause}
      onClick={() => setOpen(true)}
    >
      {open ? (
        <HealthPauseDialog
          clientId={clientId}
          clientName={clientName}
          onClose={() => setOpen(false)}
          onSaved={(notified) => {
            setOpen(false);
            onSaved(notified);
          }}
        />
      ) : null}
    </ActionButton>
  );
}
