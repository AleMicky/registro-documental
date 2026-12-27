import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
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
import { DocumentoDestinoField } from "./DocumentoDestinoField";

const VACIO = { tipoId: "", destinoId: "", observacion: "" };

export function RelacionForm({ documentoId }: { documentoId: string }) {
  const tiposQuery = useTiposRelacionQuery();
  const mutation = useCrearRelacionMutation(documentoId);
  const form = useForm<CrearRelacionFormValues>({
    resolver: zodResolver(crearRelacionSchema),
    defaultValues: VACIO,
  });
  const { errors } = form.formState;

  const onSubmit = (values: CrearRelacionFormValues) => {
    mutation.mutate(
      { ...values, observacion: values.observacion || undefined },
      { onSuccess: () => form.reset(VACIO) },
    );
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="min-w-0 space-y-3 border-b border-border/70 pb-4"
      noValidate
    >
      <FormField label="Este documento" required error={errors.tipoId?.message}>
        <Controller
          control={form.control}
          name="tipoId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="Tipo de relación..." />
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
        label="Documento relacionado"
        htmlFor="relacion-destino"
        required
        error={errors.destinoId?.message}
      >
        <Controller
          control={form.control}
          name="destinoId"
          render={({ field }) => (
            <DocumentoDestinoField
              documentoId={documentoId}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormField>

      <FormField
        label="Observación"
        htmlFor="relacion-observacion"
        error={errors.observacion?.message}
      >
        <Input
          id="relacion-observacion"
          className="h-8 text-xs"
          {...form.register("observacion")}
        />
      </FormField>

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
