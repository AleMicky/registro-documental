import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { useNivelesConfidencialidadQuery } from "../hooks/useEstadosConfidencialidad";
import { useNivelesMutations } from "../hooks/useNivelesMutations";
import {
  nivelConfidencialidadSchema,
  type NivelConfidencialidadFormValues,
} from "../schemas/niveles-confidencialidad.schema";
import { COMPACT_TABLE_CLASS, CompactCatalogCard } from "./CatalogosUi";

export function NivelesConfidencialidadTab() {
  const query = useNivelesConfidencialidadQuery(false);
  const { create, update } = useNivelesMutations();
  const form = useForm<NivelConfidencialidadFormValues>({
    resolver: zodResolver(nivelConfidencialidadSchema),
    defaultValues: { codigo: "", nombre: "" },
  });

  const onSubmit = (values: NivelConfidencialidadFormValues) => {
    create.mutate(
      { ...values, requiereAutorizacionEspecial: false, activo: true },
      { onSuccess: () => form.reset() },
    );
  };

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }
  const error = create.error ?? update.error;

  return (
    <CompactCatalogCard
      toolbar={
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            Niveles de confidencialidad
          </p>
          <p className="text-[11px] text-muted-foreground">
            «Restringe el acceso»: en esta aplicación solo ven esos documentos
            los administradores, los roles autorizados y quien los registró. No
            cambia los permisos en Alfresco.
          </p>
        </div>
      }
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mb-3 grid items-start gap-2 sm:grid-cols-3"
        noValidate
      >
        <FormField
          label="Código"
          htmlFor="nivel-codigo"
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id="nivel-codigo"
            className="h-8 text-xs"
            placeholder="SECRETO"
            {...form.register("codigo")}
          />
        </FormField>
        <FormField
          label="Nombre"
          htmlFor="nivel-nombre"
          required
          error={form.formState.errors.nombre?.message}
        >
          <Input
            id="nivel-nombre"
            className="h-8 text-xs"
            placeholder="Secreto"
            {...form.register("nombre")}
          />
        </FormField>
        <div className="pt-5">
          <Button
            type="submit"
            size="sm"
            className="h-8 w-full text-xs"
            disabled={create.isPending}
          >
            <Plus className="mr-1 size-3.5" />
            Agregar
          </Button>
        </div>
      </form>

      {error && (
        <div className="mb-3">
          <ErrorAlert message={getApiErrorMessage(error)} />
        </div>
      )}

      <Table className={COMPACT_TABLE_CLASS}>
        <TableHeader>
          <TableRow>
            <TableHead>Nivel</TableHead>
            <TableHead>Código</TableHead>
            <TableHead>Restringe el acceso</TableHead>
            <TableHead>Activo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(query.data ?? []).map((nivel) => (
            <TableRow key={nivel.id}>
              <TableCell className="font-semibold whitespace-normal">
                {nivel.nombre}
              </TableCell>
              <TableCell className="font-mono text-muted-foreground">
                {nivel.codigo}
              </TableCell>
              <TableCell>
                <Switch
                  aria-label={`Restringe el acceso: ${nivel.nombre}`}
                  checked={nivel.requiereAutorizacionEspecial}
                  disabled={update.isPending}
                  onCheckedChange={(valor) =>
                    update.mutate({
                      id: nivel.id,
                      requiereAutorizacionEspecial: valor,
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <Switch
                  aria-label={`Activo: ${nivel.nombre}`}
                  checked={nivel.activo}
                  disabled={update.isPending}
                  onCheckedChange={(valor) =>
                    update.mutate({ id: nivel.id, activo: valor })
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CompactCatalogCard>
  );
}
