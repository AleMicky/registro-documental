import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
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
  useFormatosMutations,
  useFormatosQuery,
} from "../hooks/useFormatosArchivo";
import {
  type CreateFormatoArchivoFormValues,
  createFormatoArchivoSchema,
} from "../schemas/formatos-archivo.schema";
import {
  type ActiveStatusFilter,
  CatalogStatusBadge,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  StatusFilterPills,
} from "./CatalogosUi";

export function FormatosArchivoTab() {
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const query = useFormatosQuery(false);
  const mutations = useFormatosMutations();

  const form = useForm<CreateFormatoArchivoFormValues>({
    resolver: zodResolver(createFormatoArchivoSchema),
    defaultValues: {
      categoria: "Documentos de texto",
      extension: "",
      mimeType: "",
    },
  });

  const items = query.data ?? [];
  const filtered = useMemo(() => {
    if (statusFilter === "ACTIVE") return items.filter((i) => i.activo);
    if (statusFilter === "INACTIVE") return items.filter((i) => !i.activo);
    return items;
  }, [items, statusFilter]);

  const onSubmit = (values: CreateFormatoArchivoFormValues) => {
    mutations.create.mutate(
      {
        categoria: values.categoria,
        extension: values.extension.replace(/^\./, "").toUpperCase(),
        mimeType: values.mimeType || undefined,
      },
      { onSuccess: () => form.reset({ ...values, extension: "", mimeType: "" }) },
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
            Formatos de Archivo Autorizados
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
          label="Categoría"
          htmlFor="fmt-cat"
          required
          error={form.formState.errors.categoria?.message}
        >
          <Input
            id="fmt-cat"
            className="h-8 text-xs"
            {...form.register("categoria")}
          />
        </FormField>

        <FormField
          label="Extensión"
          htmlFor="fmt-ext"
          required
          error={form.formState.errors.extension?.message}
        >
          <Input
            id="fmt-ext"
            className="h-8 text-xs"
            placeholder="DWG"
            {...form.register("extension")}
          />
        </FormField>

        <FormField label="MIME type" htmlFor="fmt-mime">
          <Input
            id="fmt-mime"
            className="h-8 text-xs"
            placeholder="Opcional"
            {...form.register("mimeType")}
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
            <TableHead>Extensión</TableHead>
            <TableHead>Categoría</TableHead>
            <TableHead>MIME</TableHead>
            <TableHead>Vista Web</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-mono font-semibold">
                .{item.extension}
              </TableCell>
              <TableCell>{item.categoria}</TableCell>
              <TableCell className="font-mono text-muted-foreground">
                {item.mimeType || "—"}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="h-5 text-[10px]">
                  {item.visualizableWeb ? "Web" : "Solo descarga"}
                </Badge>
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
