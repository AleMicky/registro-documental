import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api";
import { useCampoOpcionesMutations } from "../../hooks/useCampoOpciones";
import {
  type CampoOpcionFormValues,
  campoOpcionSchema,
} from "../../schemas/campo-opcion.schema";
import type {
  CampoAtributoItem,
  CampoOpcionItem,
} from "../../types/campo-opciones.types";
import { CampoOpcionCondiciones } from "./CampoOpcionCondiciones";

interface CampoOpcionFormProps {
  campoId: string;
  siteId: string;
  opcion: CampoOpcionItem | null;
  atributos: CampoAtributoItem[];
  todasOpciones: CampoOpcionItem[];
  onDone: () => void;
}

export function CampoOpcionForm({
  campoId,
  siteId,
  opcion,
  atributos,
  todasOpciones,
  onDone,
}: CampoOpcionFormProps) {
  const { save } = useCampoOpcionesMutations();
  const form = useForm<CampoOpcionFormValues>({
    resolver: zodResolver(campoOpcionSchema),
    defaultValues: {
      codigo: opcion?.codigo ?? "",
      valor: opcion?.valor ?? "",
      atributos: opcion?.atributos ?? {},
      padres: opcion?.padres.map((p) => p.opcionId) ?? [],
    },
  });

  const onSubmit = (values: CampoOpcionFormValues) =>
    save.mutate(
      {
        id: opcion?.id,
        payload: {
          campoId,
          siteId: opcion ? opcion.siteId : siteId,
          codigo: values.codigo,
          valor: values.valor,
          padres: values.padres,
          atributos: atributos.map((a) => ({
            atributoId: a.id,
            valor: values.atributos[a.id] ?? "",
          })),
        },
      },
      {
        onSuccess: () => {
          form.reset({ codigo: "", valor: "", atributos: {}, padres: [] });
          onDone();
        },
      },
    );

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-3 rounded-lg border border-border/70 bg-muted/25 p-3"
      noValidate
    >
      <h3 className="text-xs font-semibold">
        {opcion ? `Editar opción ${opcion.codigo}` : "Nueva opción"}
      </h3>
      {save.isError && <ErrorAlert message={getApiErrorMessage(save.error)} />}
      <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <FormField
          label="Código"
          htmlFor="opcion-codigo"
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id="opcion-codigo"
            className="h-8 font-mono text-xs"
            {...form.register("codigo")}
          />
        </FormField>
        <FormField
          label="Valor"
          htmlFor="opcion-valor"
          required
          error={form.formState.errors.valor?.message}
        >
          <Input
            id="opcion-valor"
            className="h-8 text-xs"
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
              htmlFor={`opcion-attr-${a.id}`}
            >
              <Input
                id={`opcion-attr-${a.id}`}
                type={a.tipo === "NUMERO" ? "number" : "text"}
                className="h-8 text-xs"
                {...form.register(`atributos.${a.id}`)}
              />
            </FormField>
          ))}
        </div>
      )}

      <Controller
        control={form.control}
        name="padres"
        render={({ field }) => (
          <CampoOpcionCondiciones
            campoId={campoId}
            siteId={opcion ? opcion.siteId : siteId}
            todasOpciones={todasOpciones}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <div className="flex justify-end gap-2">
        {opcion && (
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
          ) : (
            <Save className="size-3.5" />
          )}
          {opcion ? "Guardar cambios" : "Agregar opción"}
        </Button>
      </div>
    </form>
  );
}
