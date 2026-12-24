import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useCampoOpcionesMutations } from "../../hooks/useCampoOpciones";
import {
  type CampoAtributoFormValues,
  campoAtributoSchema,
} from "../../schemas/campo-opcion.schema";
import type { CampoAtributoItem } from "../../types/campo-opciones.types";

interface CampoAtributosEditorProps {
  campoId: string;
  atributos: CampoAtributoItem[];
}

export function CampoAtributosEditor({
  campoId,
  atributos,
}: CampoAtributosEditorProps) {
  const { createAtributo, removeAtributo } = useCampoOpcionesMutations();
  const form = useForm<CampoAtributoFormValues>({
    resolver: zodResolver(campoAtributoSchema),
    defaultValues: { etiqueta: "", tipo: "TEXTO" },
  });
  const onError = (err: unknown) => toast.error(getApiErrorMessage(err));

  return (
    <section className="space-y-2 rounded-lg border border-border/70 p-3">
      <div>
        <h3 className="text-xs font-semibold">Atributos de cada opción</h3>
        <p className="text-[11px] text-muted-foreground">
          Datos extra por opción, por ejemplo plazo de retención o prefijo.
        </p>
      </div>
      {atributos.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {atributos.map((a) => (
            <Badge key={a.id} variant="secondary" className="gap-1 text-[11px]">
              {a.etiqueta} · {a.tipo === "NUMERO" ? "Número" : "Texto"}
              <button
                type="button"
                aria-label={`Quitar atributo ${a.etiqueta}`}
                title="Quitar el atributo y sus valores"
                disabled={removeAtributo.isPending}
                onClick={() => removeAtributo.mutate(a.id, { onError })}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
              >
                <X className="size-2.5" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <form
        className="flex flex-wrap items-end gap-2"
        noValidate
        onSubmit={form.handleSubmit((values) =>
          createAtributo.mutate(
            { campoId, ...values },
            { onSuccess: () => form.reset(), onError },
          ),
        )}
      >
        <FormField
          label="Nombre del atributo"
          htmlFor="atributo-etiqueta"
          error={form.formState.errors.etiqueta?.message}
        >
          <Input
            id="atributo-etiqueta"
            className="h-8 w-56 text-xs"
            {...form.register("etiqueta")}
          />
        </FormField>
        <FormField label="Tipo">
          <Controller
            control={form.control}
            name="tipo"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="h-8 w-32 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TEXTO">Texto</SelectItem>
                  <SelectItem value="NUMERO">Número</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          className="h-8 gap-1 text-xs"
          disabled={createAtributo.isPending}
        >
          <Plus className="size-3.5" />
          Atributo
        </Button>
      </form>
    </section>
  );
}
