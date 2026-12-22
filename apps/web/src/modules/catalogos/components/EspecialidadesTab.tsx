import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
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
  useEspecialidadesMutations,
  useEspecialidadesQuery,
} from "../hooks/useEspecialidades";
import {
  type CreateEspecialidadFormValues,
  createEspecialidadSchema,
} from "../schemas/especialidades.schema";
import {
  type ActiveStatusFilter,
  CatalogStatusBadge,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  StatusFilterPills,
} from "./CatalogosUi";

export function EspecialidadesTab({ siteId }: { siteId?: string }) {
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const query = useEspecialidadesQuery(false, true, siteId);
  const mutations = useEspecialidadesMutations();

  const form = useForm<CreateEspecialidadFormValues>({
    resolver: zodResolver(createEspecialidadSchema),
    defaultValues: { codigo: "", nombre: "", descripcion: "" },
  });

  const items = query.data ?? [];
  const filtered = useMemo(() => {
    if (statusFilter === "ACTIVE") return items.filter((i) => i.activo);
    if (statusFilter === "INACTIVE") return items.filter((i) => !i.activo);
    return items;
  }, [items, statusFilter]);

  const onSubmit = (values: CreateEspecialidadFormValues) => {
    mutations.create.mutate(
      {
        siteId: siteId ?? null,
        codigo: values.codigo.toUpperCase(),
        nombre: values.nombre,
        descripcion: values.descripcion || undefined,
      },
      { onSuccess: () => form.reset() },
    );
  };

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  const activeCount = items.filter((i) => i.activo).length;

  return (
    <CompactCatalogCard
      toolbar={
        <>
          <span className="text-xs font-semibold text-foreground">
            Especialidades Técnicas (ENDE CORANI)
          </span>
          <StatusFilterPills
            value={statusFilter}
            onChange={setStatusFilter}
            totalCount={items.length}
            activeCount={activeCount}
            inactiveCount={items.length - activeCount}
          />
        </>
      }
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mb-3 grid gap-2 sm:grid-cols-4 items-start"
        noValidate
      >
        <FormField
          label="Código"
          htmlFor="esp-codigo"
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id="esp-codigo"
            className="h-8 text-xs"
            placeholder="CIV"
            {...form.register("codigo")}
          />
        </FormField>

        <FormField
          label="Nombre"
          htmlFor="esp-nombre"
          required
          error={form.formState.errors.nombre?.message}
        >
          <Input
            id="esp-nombre"
            className="h-8 text-xs"
            placeholder="Ingeniería Civil"
            {...form.register("nombre")}
          />
        </FormField>

        <FormField label="Descripción" htmlFor="esp-desc">
          <Input
            id="esp-desc"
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
            disabled={mutations.create.isPending}
          >
            <Plus className="mr-1 size-3.5" />
            Agregar
          </Button>
        </div>
      </form>

      {mutations.create.isError && (
        <div className="mb-3">
          <ErrorAlert message={getApiErrorMessage(mutations.create.error)} />
        </div>
      )}

      <Table className={COMPACT_TABLE_CLASS}>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-mono font-semibold">
                {item.codigo}
              </TableCell>
              <TableCell>{item.nombre}</TableCell>
              <TableCell className="text-muted-foreground">
                {item.descripcion || "—"}
              </TableCell>
              <TableCell>
                <CatalogStatusBadge active={item.activo} />
              </TableCell>
              <TableCell className="text-right space-x-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-[11px]"
                  onClick={() =>
                    mutations.toggle.mutate({
                      id: item.id,
                      activo: !item.activo,
                    })
                  }
                >
                  {item.activo ? "Desactivar" : "Activar"}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  onClick={() => mutations.remove.mutate(item.id)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CompactCatalogCard>
  );
}
