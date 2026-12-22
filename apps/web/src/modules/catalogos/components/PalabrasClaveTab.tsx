import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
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
  usePalabrasClaveMutations,
  usePalabrasClaveQuery,
} from "../hooks/usePalabrasClave";
import {
  type CreatePalabraClaveFormValues,
  createPalabraClaveSchema,
} from "../schemas/palabras-clave.schema";
import {
  CatalogStatusBadge,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
} from "./CatalogosUi";

export function PalabrasClaveTab({ siteId }: { siteId?: string }) {
  const query = usePalabrasClaveQuery(false, true, siteId);
  const mutations = usePalabrasClaveMutations();

  const form = useForm<CreatePalabraClaveFormValues>({
    resolver: zodResolver(createPalabraClaveSchema),
    defaultValues: {
      codigo: "",
      nombreNormalizado: "",
      categoria: "Componentes técnicos",
      sinonimosTexto: "",
    },
  });

  const onSubmit = (values: CreatePalabraClaveFormValues) => {
    const sinonimos = (values.sinonimosTexto ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    mutations.create.mutate(
      {
        siteId: siteId ?? null,
        codigo: values.codigo.toUpperCase(),
        nombreNormalizado: values.nombreNormalizado,
        categoria: values.categoria,
        sinonimos,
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
          Catálogo Controlado de Palabras Clave y Sinónimos
        </span>
      }
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mb-3 grid gap-2 sm:grid-cols-5 items-start"
        noValidate
      >
        <FormField
          label="Código"
          htmlFor="kw-codigo"
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id="kw-codigo"
            className="h-8 text-xs"
            placeholder="KW-026"
            {...form.register("codigo")}
          />
        </FormField>

        <FormField
          label="Término"
          htmlFor="kw-nombre"
          required
          error={form.formState.errors.nombreNormalizado?.message}
        >
          <Input
            id="kw-nombre"
            className="h-8 text-xs"
            placeholder="Vertedero"
            {...form.register("nombreNormalizado")}
          />
        </FormField>

        <FormField
          label="Categoría"
          htmlFor="kw-cat"
          required
          error={form.formState.errors.categoria?.message}
        >
          <Input
            id="kw-cat"
            className="h-8 text-xs"
            {...form.register("categoria")}
          />
        </FormField>

        <FormField label="Sinónimos (comas)" htmlFor="kw-sin">
          <Input
            id="kw-sin"
            className="h-8 text-xs"
            placeholder="aliviadero, desagüe"
            {...form.register("sinonimosTexto")}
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
            <TableHead>Término</TableHead>
            <TableHead>Categoría</TableHead>
            <TableHead>Sinónimos</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(query.data ?? []).map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-mono">{item.codigo}</TableCell>
              <TableCell className="font-medium">
                {item.nombreNormalizado}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {item.categoria}
              </TableCell>
              <TableCell>
                {item.sinonimos?.length ? item.sinonimos.join(", ") : "—"}
              </TableCell>
              <TableCell>
                <CatalogStatusBadge
                  active={item.estado === "ACTIVO"}
                  activeLabel="Activo"
                  inactiveLabel={item.estado}
                />
              </TableCell>
              <TableCell className="text-right space-x-1">
                {item.estado !== "ACTIVO" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => mutations.aprobar.mutate(item.id)}
                  >
                    <CheckCircle2 className="mr-1 size-3" />
                    Aprobar
                  </Button>
                )}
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
