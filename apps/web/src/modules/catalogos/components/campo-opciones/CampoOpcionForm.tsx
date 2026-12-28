import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useCampoOpcionesMutations } from "../../hooks/useCampoOpciones";
import {
  type CampoOpcionFormValues,
  campoOpcionSchema,
} from "../../schemas/campo-opcion.schema";
import type {
  CampoAtributoItem,
  CampoOpcionItem,
} from "../../types/campo-opciones.types";

interface CampoOpcionFormProps {
  campoId: string;
  siteId: string;
  /** Sin opción, el formulario crea una nueva. */
  opcion?: CampoOpcionItem;
  /** Datos extra que el campo ya tiene definidos, como "Sinónimos". */
  atributos: CampoAtributoItem[];
  onDone?: () => void;
}

const VACIO = { codigo: "", valor: "", atributos: {} };

export function CampoOpcionForm({
  campoId,
  siteId,
  opcion,
  atributos,
  onDone,
}: CampoOpcionFormProps) {
  const { save } = useCampoOpcionesMutations();
  const form = useForm<CampoOpcionFormValues>({
    resolver: zodResolver(campoOpcionSchema),
    defaultValues: opcion
      ? {
          codigo: opcion.codigo,
          valor: opcion.valor,
          atributos: opcion.atributos,
        }
      : VACIO,
  });
  const id = opcion?.id ?? "nueva";
  const sitio = opcion ? opcion.siteId : siteId;
  const codigo = form.register("codigo");

  const onSubmit = form.handleSubmit((values) =>
    save.mutate(
      {
        id: opcion?.id,
        payload: {
          campoId,
          siteId: sitio,
          codigo: values.codigo,
          valor: values.valor,
          // Sin edición en pantalla: se reenvían para no borrar las guardadas.
          padres: opcion?.padres.map((p) => p.opcionId) ?? [],
          atributos: atributos.map((a) => ({
            atributoId: a.id,
            valor: values.atributos[a.id] ?? "",
          })),
        },
      },
      {
        onSuccess: () => {
          if (onDone) return onDone();
          form.reset(VACIO);
          form.setFocus("codigo");
        },
      },
    ),
  );

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={(e) => {
        // Escape cancela la edición sin cerrar el panel.
        if (e.key !== "Escape" || !onDone) return;
        e.stopPropagation();
        onDone();
      }}
      className={cn(
        "space-y-3 p-3",
        opcion ? "bg-muted/30" : "rounded-lg border border-border/70",
      )}
      noValidate
    >
      {save.isError && <ErrorAlert message={getApiErrorMessage(save.error)} />}

      <div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <FormField
          label="Código"
          htmlFor={`${id}-codigo`}
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id={`${id}-codigo`}
            className="h-9 font-mono text-sm"
            placeholder="Ej. ELE"
            autoFocus
            {...codigo}
            onChange={(e) => {
              // Mayúsculas al escribir, sin mover el cursor. Un código ya
              // guardado no cambia si no se toca.
              const input = e.target;
              const cursor = input.selectionStart;
              input.value = input.value.toUpperCase();
              input.setSelectionRange(cursor, cursor);
              void codigo.onChange(e);
            }}
          />
        </FormField>
        <FormField
          label="Nombre"
          htmlFor={`${id}-valor`}
          required
          error={form.formState.errors.valor?.message}
        >
          <Input
            id={`${id}-valor`}
            className="h-9 text-sm"
            placeholder="Ej. Eléctrica"
            {...form.register("valor")}
          />
        </FormField>
      </div>

      {atributos.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {atributos.map((a) => (
            <FormField
              key={a.id}
              label={a.etiqueta}
              htmlFor={`${id}-attr-${a.id}`}
            >
              <Input
                id={`${id}-attr-${a.id}`}
                type={a.tipo === "NUMERO" ? "number" : "text"}
                className="h-9 text-sm"
                {...form.register(`atributos.${a.id}`)}
              />
            </FormField>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2">
        {onDone && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={onDone}
          >
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={save.isPending}
        >
          {save.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : opcion ? (
            <Save className="size-3.5" />
          ) : (
            <Plus className="size-3.5" />
          )}
          {opcion ? "Guardar cambios" : "Agregar valor"}
        </Button>
      </div>
    </form>
  );
}
