import { useFieldArray, useFormContext } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { whatsappNumbersLimit, type ContactValues } from "./branch-contact";

// RW-ajustes-sucursal-editar-contacto and RW-ajustes-sucursal-dos-numeros
// (follow-up 333): «Cómo llegar» opens the link; each number is one
// «Escríbenos por WhatsApp», labelled so the Client knows whom she writes.
export function BranchContactFields() {
  const form = useFormContext<ContactValues>();
  const numbers = useFieldArray({
    control: form.control,
    name: "whatsappNumbers",
  });

  return (
    <>
      <FormField
        control={form.control}
        name="mapsUrl"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Link de Google Maps</FormLabel>
            <FormControl>
              <Input inputMode="url" {...field} />
            </FormControl>
            <FormDescription>
              Opcional. Lo abre el botón «Cómo llegar» en la app de clientas.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 tipo-etiqueta text-texto">WhatsApp</legend>
        {numbers.fields.length === 0 ? null : (
          <div
            aria-hidden="true"
            className="grid grid-cols-[1fr_1fr_auto] gap-2 tipo-secundario text-texto"
          >
            <span>Número</span>
            <span>Etiqueta (opcional)</span>
            <span className="w-[52px]" />
          </div>
        )}
        {numbers.fields.map((row, index) => (
          <div
            key={row.id}
            className="grid grid-cols-[1fr_1fr_auto] items-start gap-2"
          >
            <FormField
              control={form.control}
              name={`whatsappNumbers.${index}.phone`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">{`Número ${index + 1}`}</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="tel"
                      placeholder="+591 69041516"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`whatsappNumbers.${index}.label`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">{`Etiqueta del número ${index + 1}`}</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej.: Recepción" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              variant="link"
              className="min-h-[44px]"
              aria-label={`Quitar el número ${index + 1}`}
              onClick={() => numbers.remove(index)}
            >
              Quitar
            </Button>
          </div>
        ))}
        {numbers.fields.length < whatsappNumbersLimit ? (
          <Button
            variant="link"
            className="self-start"
            onClick={() => numbers.append({ phone: "", label: "" })}
          >
            + Agregar número
          </Button>
        ) : (
          <p className="tipo-secundario text-texto">Hasta 5 números.</p>
        )}
        <p className="tipo-secundario text-texto">
          Cada número sale en la app como «Escríbenos por WhatsApp». Con la
          etiqueta la clienta sabe a quién escribe.
        </p>
      </fieldset>
    </>
  );
}
