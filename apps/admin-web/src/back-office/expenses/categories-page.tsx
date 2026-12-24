import type { AdminExpenseCategoryDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Flag, Trash2 } from "../../components/ui/icons";
import { useState } from "react";
import { isForbidden } from "../../components/page/is-forbidden";
import { PageNotice } from "../../components/page/page-notice";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { Button } from "../../components/ui/button";
import { SidePanelBody } from "../../components/panel/side-panel";
import { IconDisc } from "../../components/ui/icon-disc";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { StatusPill } from "../../components/ui/status-pill";
import { InlineError } from "../../components/ui/inline-error";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { backOfficeProblem } from "../back-office-problems";
import { CategoryAdder } from "./category-adder";
import {
  expenseCategoriesQueryOptions,
  useCategoryChange,
} from "./expense-queries";

function CategoryRow({
  category,
  onDelete,
}: {
  category: AdminExpenseCategoryDto;
  onDelete: () => void;
}) {
  return (
    <li className="flex min-h-16 items-center gap-2.5">
      <IconDisc>
        <Flag size={20} aria-hidden="true" />
      </IconDisc>
      <span className="min-w-0 flex-1 tipo-titulo-fila break-words">
        {category.name}
      </span>
      {/* A used one keeps its history: it says why it has no button. */}
      {category.inUse ? (
        <StatusPill tone="neutral">En uso</StatusPill>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Eliminar ${category.name}`}
          title="Eliminar"
          onClick={onDelete}
          className="-mr-3 shrink-0 text-peligro"
        >
          <Trash2 size={18} aria-hidden="true" />
        </Button>
      )}
    </li>
  );
}

// AW15: the studio's Expense Categories, plain labels with no Branch of
// their own (BKO-001 D13). A label no Expense uses is deleted outright; a
// used one keeps its history and cannot be (the backend refuses it too).
// Follow-up 233 (P06): a panel opened from «Editar categorías» on Gastos.
export function ExpenseCategoriesEditor() {
  const query = useQuery(expenseCategoriesQueryOptions());
  const change = useCategoryChange();
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminExpenseCategoryDto | null>(
    null,
  );

  const remove = async (category: AdminExpenseCategoryDto) => {
    setNotice(null);
    setFailure(null);
    try {
      await change.mutateAsync({
        kind: "delete",
        expenseCategoryId: category.id,
      });
      setNotice(`Categoría «${category.name}» eliminada.`);
    } catch (error) {
      setFailure(backOfficeProblem(error).message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <SidePanelBody>
      <p className="tipo-secundario text-texto">Todo el estudio</p>
      {notice === null ? null : <PageNotice>{notice}</PageNotice>}
      {query.isPending ? (
        <LoadingNotice rows={2} written>
          Cargando categorías…
        </LoadingNotice>
      ) : query.isError ? (
        <QueryFailure
          error={query.error}
          what="las categorías"
          onRetry={() => void query.refetch()}
        />
      ) : query.data.length === 0 ? (
        <NeutralNotice icon="info" still>
          Todavía no hay categorías. Agrega la primera abajo.
        </NeutralNotice>
      ) : (
        <ul
          aria-label="Categorías de gasto"
          className="flex flex-col divide-y divide-borde border-y border-borde text-texto md:rounded-tarjeta md:border md:px-4"
        >
          {query.data.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              onDelete={() => setDeleting(category)}
            />
          ))}
        </ul>
      )}
      {failure === null ? null : <InlineError>{failure}</InlineError>}
      {isForbidden(query.error) ? null : (
        <CategoryAdder
          onAdded={(category) => {
            setFailure(null);
            setNotice(`Categoría «${category.name}» agregada.`);
          }}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={`¿Eliminar «${deleting?.name ?? ""}»?`}
        confirmLabel="Eliminar"
        busy={change.isPending}
        onConfirm={() => {
          if (deleting !== null) void remove(deleting);
        }}
      >
        <p>Deja de aparecer al registrar un gasto. Ningún gasto la usa.</p>
      </ConfirmDialog>
    </SidePanelBody>
  );
}
