import {
  contactOutcomeLabels,
  type LogClientContactDtoOutcome,
} from "@pilates/api-contracts";
import { isCompletePhone, phoneWithFlag } from "@pilates/phone-number";
import { useId, useState, type FormEvent } from "react";
import { ChoiceChips } from "../../components/form/choice-chips";
import {
  SidePanel,
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { useLogContact } from "./contact-alert-queries";
import type { ContactTarget } from "./contact-actions";

const outcomes = Object.entries(contactOutcomeLabels) as [
  LogClientContactDtoOutcome,
  string,
][];

/** The note's limit (backend `LogClientContactDto`). */
const noteMaxLength = 500;

type OnLogged = (
  outcome: LogClientContactDtoOutcome,
  person: ContactTarget,
) => void;

function LogContactForm({
  person,
  onLogged,
}: {
  person: ContactTarget;
  onLogged: OnLogged;
}) {
  const log = useLogContact(person.clientId);
  const noteId = useId();
  const [outcome, setOutcome] = useState<LogClientContactDtoOutcome | "">("");
  const [note, setNote] = useState("");
  const [failure, setFailure] = useState<string | null>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (outcome === "") {
      setFailure("Elige qué pasó.");
      return;
    }
    setFailure(null);
    try {
      const trimmed = note.trim();
      await log.mutateAsync({
        outcome,
        ...(trimmed === "" ? {} : { note: trimmed }),
      });
      onLogged(outcome, person);
    } catch {
      setFailure("No pudimos anotar el contacto. Inténtalo de nuevo.");
    }
  };

  return (
    <form
      onSubmit={(event) => void save(event)}
      className="flex flex-1 flex-col"
    >
      <SidePanelBody>
        <ChoiceChips
          legend="¿Qué pasó?"
          showLegend
          name="contact-outcome"
          value={outcome}
          options={outcomes}
          onChange={setOutcome}
          className="flex-wrap gap-1.5 *:flex-none"
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={noteId}>Nota (opcional)</Label>
          <Textarea
            id={noteId}
            value={note}
            maxLength={noteMaxLength}
            rows={3}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </SidePanelBody>
      <SidePanelFooter>
        {failure === null ? null : <InlineError>{failure}</InlineError>}
        <Button type="submit" busy={log.isPending}>
          Guardar
        </Button>
      </SidePanelFooter>
    </form>
  );
}

/** «Anotar contacto»: what happened with her, and a note if it helps. */
export function LogContactPanel({
  person,
  onClose,
  onLogged,
}: {
  person: ContactTarget | null;
  onClose: () => void;
  onLogged: OnLogged;
}) {
  const phone =
    person !== null && person.phone !== null && isCompletePhone(person.phone)
      ? ` · ${phoneWithFlag(person.phone)}`
      : "";
  return (
    <SidePanel
      open={person !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Anotar contacto"
      description={person === null ? undefined : `${person.name}${phone}`}
    >
      {person === null ? null : (
        <LogContactForm
          key={person.clientId}
          person={person}
          onLogged={onLogged}
        />
      )}
    </SidePanel>
  );
}
