import { pastCivilDateField } from "../../components/form/date-field";
import { bolivianosField } from "../../components/form/money-field";

export const amountAndDateSchema = {
  amountCentavos: bolivianosField({
    invalid: "Escribe un monto como 450,50.",
    zero: "El monto debe ser mayor a cero.",
  }),
  date: pastCivilDateField("Elige la fecha del gasto."),
};
