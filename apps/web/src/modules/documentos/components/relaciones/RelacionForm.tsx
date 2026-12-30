import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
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
import {
  useCrearRelacionMutation,
  useTiposRelacionQuery,
} from "../../hooks/useDocumentoRelaciones";
import {
  type CrearRelacionFormValues,
  crearRelacionSchema,
} from "../../schemas/relaciones.schema";
import type { Documento } from "../../types/documento.types";
import { DocumentoDestinoField } from "./DocumentoDestinoField";

const VACIO = { tipoId: "", destinoId: "", observacion: "" };

export function RelacionForm({ documento }: { documento: Documento }) {
  const tiposQuery = useTiposRelacionQuery();
  const mutation = useCrearRelacionMutation(documento.id);
  const [destino, setDestino] = useState<Documento | null>(null);
  const form = useForm<CrearRelacionFormValues>({
    resolver: zodResolver(crearRelacionSchema),
    defaultValues: VACIO,
  });
  const { errors } = form.formState;
  const tipoId = useWatch({ control: form.control, name: "tipoId" });
  const tipo = tiposQuery.data?.find((t) => t.id === tipoId);

  const onSubmit = (values: CrearRelacionFormValues) => {
    mutation.mutate(
      { ...values, observacion: values.observacion || undefined },
      {
        onSuccess: () => {
          form.reset(VACIO);
          setDestino(null);
        },
      },
    );
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="min-w-0 space-y-3 border-t border-border/70 pt-4"
      noValidate
    >
      <h3 className="text-sm font-semibold">Agregar una relación</h3>

      <FormField label="¿Qué relación tiene este documento con el otro?" required error={errors.tipoId?.message}>
        <Controller
          control={form.control}
          name="tipoId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="Elige la relación..." />
              </SelectTrigger>
              <SelectContent>
                {(tiposQuery.data ?? []).map((tipo) => (
                  <SelectItem key={tipo.id} value={tipo.id}>
                    {tipo.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        label="¿Con qué documento?"
        htmlFor="relacion-destino"
        required
        error={errors.destinoId?.message}
      >
        <Controller
          control={form.control}
          name="destinoId"
          render={({ field }) => (
            <DocumentoDestinoField
              documentoId={documento.id}
              elegido={destino}
              onChange={(elegido) => {
                setDestino(elegido);
                field.onChange(elegido?.id ?? "");
              }}
            />
          )}
        />
      </FormField>

      <FormField
        label="Observación (opcional)"
        htmlFor="relacion-observacion"
        error={errors.observacion?.message}
      >
        <Input
          id="relacion-observacion"
          className="h-8 text-xs"
          {...form.register("observacion")}
        />
      </FormField>

      {tipo && destino && (
        <p
          aria-live="polite"
          className="rounded-md border bg-muted/30 px-3 py-2 text-xs break-words"
        >
          Quedará así: <strong>{documento.titulo}</strong>{" "}
          <span className="lowercase">{tipo.nombre}</span>{" "}
          <strong>{destino.titulo}</strong>.
        </p>
      )}

      {tiposQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(tiposQuery.error)} />
      )}
      {mutation.isError && (
        <ErrorAlert message={getApiErrorMessage(mutation.error)} />
      )}

      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          className="h-8 text-xs"
          disabled={mutation.isPending}
        >
          {mutation.isPending && (
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
          )}
          Relacionar
        </Button>
      </div>
    </form>
  );
}
