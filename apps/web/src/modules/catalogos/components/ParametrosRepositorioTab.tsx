import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import {
  useParametrosRepositorioQuery,
  useUpsertParametroMutation,
} from "../hooks/useParametrosRepositorio";
import {
  type UpsertParametroFormValues,
  upsertParametroSchema,
} from "../schemas/parametros-repositorio.schema";
import { COMPACT_TABLE_CLASS, CompactCatalogCard } from "./CatalogosUi";

export function ParametrosRepositorioTab() {
  const query = useParametrosRepositorioQuery(false);
  const upsertMutation = useUpsertParametroMutation();

  const form = useForm<UpsertParametroFormValues>({
    resolver: zodResolver(upsertParametroSchema),
    defaultValues: {
      clave: "",
      valor: "",
      categoria: "CODIFICACION",
      descripcion: "",
    },
  });

  const onSubmit = (values: UpsertParametroFormValues) => {
    upsertMutation.mutate(
      {
        clave: values.clave.toUpperCase(),
        valor: values.valor,
        categoria: values.categoria.toUpperCase(),
        descripcion: values.descripcion || undefined,
      },
      { onSuccess: () => form.reset() },
    );
  };

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  return (
    <CompactCatalogCard
      toolbar={
        <span className="text-xs font-semibold text-foreground">
          Parámetros Dinámicos del Repositorio y Alfresco (Sin Valores Quemados)
        </span>
      }
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mb-3 grid gap-2 sm:grid-cols-5 items-start"
        noValidate
      >
        <FormField
          label="Clave"
          htmlFor="param-clave"
          required
          error={form.formState.errors.clave?.message}
        >
          <Input
            id="param-clave"
            className="h-8 text-xs font-mono"
            placeholder="INSTITUCION_PREFIJO"
            {...form.register("clave")}
          />
        </FormField>

        <FormField
          label="Valor"
          htmlFor="param-valor"
          required
          error={form.formState.errors.valor?.message}
        >
          <Input
            id="param-valor"
            className="h-8 text-xs"
            placeholder="EC"
            {...form.register("valor")}
          />
        </FormField>

        <FormField
          label="Categoría"
          htmlFor="param-cat"
          required
          error={form.formState.errors.categoria?.message}
        >
          <Input
            id="param-cat"
            className="h-8 text-xs"
            {...form.register("categoria")}
          />
        </FormField>

        <FormField label="Descripción" htmlFor="param-desc">
          <Input
            id="param-desc"
            className="h-8 text-xs"
            placeholder="Opcional"
            {...form.register("descripcion")}
          />
        </FormField>

        <div className="pt-5">
          <Button
            type="submit"
            size="sm"
            className="h-8 w-full text-xs"
            disabled={upsertMutation.isPending}
          >
            <Save className="mr-1 size-3.5" />
            Guardar
          </Button>
        </div>
      </form>

      {upsertMutation.isError && (
        <div className="mb-3">
          <ErrorAlert message={getApiErrorMessage(upsertMutation.error)} />
        </div>
      )}

      <Table className={COMPACT_TABLE_CLASS}>
        <TableHeader>
          <TableRow>
            <TableHead>Clave</TableHead>
            <TableHead>Valor</TableHead>
            <TableHead>Categoría</TableHead>
            <TableHead>Descripción</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(query.data ?? []).map((item) => (
            <TableRow
              key={item.id}
              className="cursor-pointer"
              onClick={() =>
                form.reset({
                  clave: item.clave,
                  valor: item.valor,
                  categoria: item.categoria,
                  descripcion: item.descripcion ?? "",
                })
              }
            >
              <TableCell className="font-mono font-semibold">
                {item.clave}
              </TableCell>
              <TableCell className="font-mono">{item.valor}</TableCell>
              <TableCell>
                <Badge variant="outline" className="h-5 text-[10px]">
                  {item.categoria}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {item.descripcion || "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CompactCatalogCard>
  );
}
