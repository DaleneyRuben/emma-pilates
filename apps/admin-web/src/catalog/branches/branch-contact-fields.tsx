import { useEffect, useRef } from "react";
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
import { Plus } from "../../components/ui/icons";
import { Input } from "../../components/ui/input";
import { TextLink } from "../../components/ui/text-link";
import { whatsappNumbersLimit, type ContactValues } from "./branch-contact";

// RW-ajustes-sucursal-editar-contacto and RW-ajustes-sucursal-dos-numeros
// (follow-up 333): «Cómo llegar» opens the link; each number is one
// «Escríbenos por WhatsApp», labelled so the Client knows whom she writes.
export function BranchContactFields() {
  const form = useFormContext<ContactValues>();
  const addButton = useRef<HTMLButtonElement>(null);
  const numbers = useFieldArray({
    control: form.control,
    name: "whatsappNumbers",
  });
  // Focus stays in the list after «Quitar»: on the row that moves up, or
  // on «Agregar número» when the last row goes (independent review).
  const focusAfterRemove = useRef<number | "add" | null>(null);
  useEffect(() => {
    const target = focusAfterRemove.current;
    focusAfterRemove.current = null;
    if (target === "add") addButton.current?.focus();
    else if (target !== null) form.setFocus(`whatsappNumbers.${target}.phone`);
  }, [numbers.fields, form]);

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
      <FormField
        control={form.control}
        name="reviewUrl"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Link para dejar una reseña</FormLabel>
            <FormControl>
              <Input inputMode="url" {...field} />
            </FormControl>
            <FormDescription>
              Opcional. Lo abre el botón del mensaje «Tu primer mes».
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 tipo-compacto-500 text-texto">WhatsApp</legend>
        {numbers.fields.length === 0 ? null : (
          <div
            aria-hidden="true"
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 max-[374.98px]:hidden tipo-secundario text-texto"
          >
            <span>Número</span>
            <span>Etiqueta (opcional)</span>
            <span className="w-12" />
          </div>
        )}
        {numbers.fields.map((row, index) => (
          <div
            key={row.id}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2 max-[374.98px]:grid-cols-[minmax(0,1fr)_auto] max-[374.98px]:items-end"
          >
            <FormField
              control={form.control}
              name={`whatsappNumbers.${index}.phone`}
              render={({ field }) => (
                <FormItem className="max-[374.98px]:col-span-2">
                  <FormLabel className="sr-only max-[374.98px]:not-sr-only">{`Número ${index + 1}`}</FormLabel>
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
                  <FormLabel className="sr-only max-[374.98px]:not-sr-only">{`Etiqueta del número ${index + 1}`}</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej.: Recepción" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <TextLink
              danger
              className="h-[52px] w-12 justify-center"
              aria-label={`Quitar el número ${index + 1}`}
              onClick={() => {
                focusAfterRemove.current =
                  numbers.fields.length > index + 1 ? index : "add";
                numbers.remove(index);
              }}
            >
              Quitar
            </TextLink>
          </div>
        ))}
        {numbers.fields.length < whatsappNumbersLimit ? (
          <Button
            ref={addButton}
            variant="neutral"
            size="sm"
            className="self-start"
            onClick={() => numbers.append({ phone: "", label: "" })}
          >
            <Plus aria-hidden="true" />
            Agregar número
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
