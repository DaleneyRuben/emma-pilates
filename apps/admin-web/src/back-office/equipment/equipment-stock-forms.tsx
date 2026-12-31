import type { EquipmentStockDto } from "@pilates/api-contracts";
import { useId, useState, type FormEvent } from "react";
import { useIdempotencyKey } from "../../api/idempotency-key";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { fieldMessageClass } from "../../components/form/form";
import { FormErrorSummaryBox } from "../../components/form/form-error-summary";
import { isMissing } from "../../components/form/form-errors";
import { StepButtons } from "../../components/form/step-buttons";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { cn } from "../../lib/cn";
import { backOfficeProblem } from "../back-office-problems";
import { DescriptionField, Failure } from "./equipment-forms";
import { damagedLabel, parseQuantity } from "./equipment-format";
import { useBranchStock, useEquipmentChange } from "./equipment-queries";

function Stepper({
  value,
  max,
  error = null,
  onChange,
}: {
  value: number;
  max: number;
  /** Why the server refused this many. */
  error?: string | null;
  onChange: (value: number) => void;
}) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-col gap-1.5"
    >
      <span id={labelId} className="tipo-compacto-500 text-texto">
        ¿Cuántos?
      </span>
      <StepButtons
        value={value}
        min={1}
        max={max}
        less="Uno menos"
        more="Uno más"
        onChange={onChange}
      >
        <span
          aria-live="polite"
          className={cn(
            "flex h-[52px] min-w-16 items-center justify-center rounded-control border bg-superficie px-3 tipo-titulo-seccion text-texto tabular",
            error === null ? "border-borde-fuerte" : "border-peligro",
          )}
        >
          {value}
        </span>
      </StepButtons>
      {error === null ? (
        <p className="tipo-secundario text-texto">{`De ${max} que ${max === 1 ? "se puede" : "se pueden"} usar.`}</p>
      ) : (
        <p role="alert" className={fieldMessageClass}>
          {error}
        </p>
      )}
    </div>
  );
}

// Follow-up 269 «Registrar daño»: how many (1 up to the usable ones) and
// what happened; it is an open fault like a machine's.
export function DamageForm({
  branchId,
  stock: snapshot,
  onDone,
}: {
  branchId: string;
  stock: EquipmentStockDto;
  onDone: (notice: string) => void;
}) {
  const change = useEquipmentChange(branchId);
  const keyFor = useIdempotencyKey();
  const stock = useBranchStock(branchId, snapshot);
  const descriptionId = useId();
  const [count, setCount] = useState(1);
  const [description, setDescription] = useState("");
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [exceeds, setExceeds] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFailure(null);
    setExceeds(false);
    const text = description.trim();
    if (text === "") {
      setDescriptionError("Cuenta qué pasó.");
      return;
    }
    setDescriptionError(null);
    try {
      await change.mutateAsync({
        kind: "damage",
        input: {
          branchId,
          typeId: stock.typeId,
          quantity: count,
          description: text,
        },
        idempotencyKey: keyFor([branchId, stock.typeId, count, text]),
      });
      onDone(`Registramos ${damagedLabel(count)} en ${stock.typeName}.`);
    } catch (error) {
      const problem = backOfficeProblem(error);
      if (problem.code === "equipment_damage_exceeds_usable") {
        setExceeds(true);
      } else {
        setFailure(problem.message);
      }
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <SidePanelBody>
        <FormErrorSummaryBox
          announce={false}
          count={descriptionError !== null && isMissing(description) ? 1 : 0}
        />
        <Stepper
          value={count}
          max={stock.usable}
          error={
            exceeds
              ? `Solo hay ${stock.usable} que ${stock.usable === 1 ? "se puede" : "se pueden"} usar.`
              : null
          }
          onChange={(value) => {
            setExceeds(false);
            setCount(value);
          }}
        />
        <DescriptionField
          id={descriptionId}
          example="uno se pinchó"
          value={description}
          error={descriptionError}
          onChange={setDescription}
        />
        <Failure message={failure} />
      </SidePanelBody>
      <SidePanelFooter>
        <Button type="submit" size="lg" busy={change.isPending}>
          Registrar daño
        </Button>
      </SidePanelFooter>
    </form>
  );
}

// Follow-up 269 «Cambiar cantidad»: the Branch's total, damaged included,
// never below the open damage.
export function QuantityForm({
  branch,
  stock: snapshot,
  onDone,
}: {
  branch: { id: string; name: string };
  stock: EquipmentStockDto;
  onDone: (notice: string) => void;
}) {
  const change = useEquipmentChange(branch.id);
  const stock = useBranchStock(branch.id, snapshot);
  const quantityId = useId();
  const [quantity, setQuantity] = useState(String(snapshot.quantity));
  const [problem, setProblem] = useState<"invalid" | "below" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const error =
    problem === "invalid"
      ? "Escribe una cantidad del 0 al 9999."
      : problem === "below"
        ? `No puede ser menor que los dañados (${stock.damaged}).`
        : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFailure(null);
    const count = quantity === "" ? null : parseQuantity(quantity);
    if (count === null) {
      setProblem("invalid");
      return;
    }
    if (count < stock.damaged) {
      setProblem("below");
      return;
    }
    setProblem(null);
    try {
      await change.mutateAsync({
        kind: "set-stock",
        input: { branchId: branch.id, typeId: stock.typeId, quantity: count },
      });
      onDone(
        `${stock.typeName}: ahora ${count === 1 ? "es" : "son"} ${count}.`,
      );
    } catch (refusal) {
      const answer = backOfficeProblem(refusal);
      if (answer.code === "equipment_quantity_below_damaged") {
        setProblem("below");
      } else {
        setFailure(answer.message);
      }
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <SidePanelBody>
        <FormErrorSummaryBox
          announce={false}
          count={error !== null && isMissing(quantity) ? 1 : 0}
        />
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor={quantityId}
          >{`Cantidad en Sucursal ${branch.name}`}</Label>
          <Input
            id={quantityId}
            inputMode="numeric"
            value={quantity}
            aria-invalid={error !== null}
            aria-describedby={`${quantityId}-help`}
            onChange={(event) => setQuantity(event.target.value.trim())}
          />
          {error === null ? null : (
            <p role="alert" className={fieldMessageClass}>
              {error}
            </p>
          )}
          <p id={`${quantityId}-help`} className="tipo-secundario text-texto">
            Cuenta también los dañados. Si se perdieron o se botaron, baja el
            número.
          </p>
        </div>
        <Failure message={failure} />
      </SidePanelBody>
      <SidePanelFooter>
        <Button type="submit" size="lg" busy={change.isPending}>
          Guardar
        </Button>
      </SidePanelFooter>
    </form>
  );
}
