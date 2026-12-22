import { useId } from "react";
import { fieldMessageClass } from "../../components/form/form";
import { InlineError } from "../../components/ui/inline-error";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import type { ReferralCodeDraft } from "./use-referral-code-draft";

// BKM-011 (follow-up 143): a Trainer's personal Referral Code on AW24.
// Enter submits the whole panel, as in any other field.
export function TrainerReferralCodeField({
  draft,
}: {
  draft: ReferralCodeDraft;
}) {
  const id = useId();
  if (draft.query.data === undefined) {
    return draft.query.isError ? (
      <InlineError still>No pudimos leer su código personal.</InlineError>
    ) : null;
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Código personal</Label>
      <Input
        id={id}
        autoComplete="off"
        aria-invalid={draft.error !== null}
        aria-describedby={`${id}-help`}
        placeholder="Ej.: CARLA"
        value={draft.value}
        onChange={(event) => draft.change(event.target.value)}
      />
      {draft.error === null ? null : (
        <p role="alert" className={fieldMessageClass}>
          {draft.error}
        </p>
      )}
      <p id={`${id}-help`} className="tipo-secundario text-texto">
        Las clientas que se registran con este código quedan como traídas por
        ella.
      </p>
    </div>
  );
}
