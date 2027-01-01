import { zodResolver } from "@hookform/resolvers/zod";
import type { AdminExpenseCategoryDto } from "@pilates/api-contracts";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { Button } from "../../components/ui/button";
import { Textarea } from "../../components/ui/textarea";
import { backOfficeProblem } from "../back-office-problems";
import { useCategoryChange } from "./expense-queries";

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(60, "Hasta 60 caracteres."),
});
type CategoryInput = z.infer<typeof categorySchema>;

/**
 * AW15's inline "+ Agregar categoría" row, also opened from AW14's "+ Nueva
 * categoría" link. It is not a <form> of its own, so it can live inside the
 * Expense form: Enter or "Agregar" adds the label.
 */
export function CategoryAdder({
  autoFocus = false,
  onAdded,
}: {
  autoFocus?: boolean;
  onAdded: (category: AdminExpenseCategoryDto) => void;
}) {
  const change = useCategoryChange();
  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "" },
  });

  const add = form.handleSubmit(async ({ name }) => {
    try {
      const category = await change.mutateAsync({ kind: "create", name });
      form.reset();
      if (category !== null) onAdded(category);
    } catch (error) {
      form.setError("name", { message: backOfficeProblem(error).message });
    }
  });

  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Nombre de la categoría</FormLabel>
            <div className="flex items-center gap-2.5">
              <FormControl>
                {/* One line that grows with a long name; never two. */}
                <Textarea
                  rows={1}
                  autoFocus={autoFocus}
                  placeholder="Ej.: Limpieza"
                  className="min-h-[52px]"
                  {...field}
                  onChange={(event) =>
                    field.onChange(event.target.value.replace(/\s*\n\s*/g, " "))
                  }
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    void add();
                  }}
                />
              </FormControl>
              <Button
                variant="neutral"
                size="sm"
                busy={change.isPending}
                onClick={() => void add()}
              >
                Agregar
              </Button>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
    </Form>
  );
}
