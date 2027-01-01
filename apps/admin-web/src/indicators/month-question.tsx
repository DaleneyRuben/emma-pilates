import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "../components/ui/button";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import { askNarrativeQuestionRequest } from "./narrative-queries";

/** The Administrator asks about the month; the server answers in words. */
export function MonthQuestion({ month }: { month: string }) {
  const [question, setQuestion] = useState("");
  const asked = useMutation({ mutationFn: askNarrativeQuestionRequest });
  const trimmed = question.trim();
  return (
    <div className="mt-3.5 flex flex-col gap-3.5">
      <form
        className="flex flex-col gap-3 min-[700px]:flex-row min-[700px]:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed.length === 0) return;
          asked.mutate({ month, question: trimmed });
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 tipo-titulo-fila text-texto">
          Pregunta sobre el mes
          <Input
            value={question}
            maxLength={200}
            onChange={(event) => setQuestion(event.target.value)}
          />
        </label>
        <Button type="submit" busy={asked.isPending}>
          Preguntar
        </Button>
      </form>
      {asked.isError ? (
        <InlineError>No pudimos responder la pregunta.</InlineError>
      ) : asked.data === undefined ? null : (
        <p className="tipo-cuerpo text-texto">{asked.data.answer}</p>
      )}
    </div>
  );
}
