import { zodResolver } from "@hookform/resolvers/zod";
import {
  Copy,
  Eye,
  FileText,
  Folder,
  Link2,
  Loader2,
  Search,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActionIconButton,
  EmptyState,
  ErrorAlert,
  FormField,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { openAlfrescoNodeInViewer } from "@/modules/alfresco";
import {
  useBusquedaAftsQuery,
  useCreateSharedLinkMutation,
} from "../hooks/useBusquedaAfts";
import {
  type BusquedaAftsFormValues,
  busquedaAftsSchema,
} from "../schemas/busqueda.schema";
import { BusquedaAftsAyudaDialog } from "./BusquedaAftsAyudaDialog";

export function BusquedaAftsTab() {
  const [submittedParams, setSubmittedParams] = useState<{
    query: string;
    nodeType?: string;
    aspect?: string;
    siteId?: string;
    skipCount: number;
    maxItems: number;
  } | null>(null);

  const form = useForm<BusquedaAftsFormValues>({
    resolver: zodResolver(busquedaAftsSchema),
    defaultValues: {
      query: "cm:name:*",
      nodeType: "",
      aspect: "",
      siteId: "",
    },
  });

  const searchQuery = useBusquedaAftsQuery(submittedParams);
  const createSharedLinkMutation = useCreateSharedLinkMutation();

  const onSubmit = (values: BusquedaAftsFormValues) => {
    setSubmittedParams({
      query: values.query.trim(),
      nodeType: values.nodeType?.trim() || undefined,
      aspect: values.aspect?.trim() || undefined,
      siteId: values.siteId?.trim() || undefined,
      skipCount: 0,
      maxItems: 25,
    });
  };

  const handleCopyId = async (id: string) => {
    await navigator.clipboard.writeText(id);
    toast.success("ID de nodo copiado al portapapeles.");
  };

  const handleShareNode = async (nodeId: string, name: string) => {
    try {
      const link = await createSharedLinkMutation.mutateAsync({ nodeId });
      toast.success(`Enlace compartido creado para "${name}" (ID: ${link.id}).`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const items = searchQuery.data?.items ?? [];
  const pagination = searchQuery.data?.pagination;

  return (
    <div className="space-y-3">
      <Card className="gap-0 border-border/80 py-0">
        <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
              <Search className="size-4 text-primary" />
              Consola de Búsqueda AFTS (OpenSearch / Alfresco)
            </CardTitle>
            <CardDescription className="text-xs">
              Ejecuta consultas AFTS administrativas sobre nodos, propiedades, aspectos y sitios del repositorio.
            </CardDescription>
          </div>
          <BusquedaAftsAyudaDialog
            onUsarEjemplo={(consulta) =>
              form.setValue("query", consulta, { shouldValidate: true })
            }
          />
        </div>
        <CardContent className="p-4">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div className="md:col-span-2">
                <FormField
                  label="Consulta AFTS"
                  required
                  error={form.formState.errors.query?.message}
                >
                  <Input
                    {...form.register("query")}
                    placeholder="Ej. cm:name:*contrato* OR TEXT:transformador"
                    className="h-8 font-mono text-xs"
                  />
                </FormField>
              </div>
              <FormField label="Tipo (opcional)">
                <Input
                  {...form.register("nodeType")}
                  placeholder="Ej. cm:content o cm:folder"
                  className="h-8 font-mono text-xs"
                />
              </FormField>
              <FormField label="Aspecto (opcional)">
                <Input
                  {...form.register("aspect")}
                  placeholder="Ej. ende:fichaDocumental"
                  className="h-8 font-mono text-xs"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="w-full max-w-xs">
                <FormField label="Sitio (siteId opcional)">
                  <Input
                    {...form.register("siteId")}
                    placeholder="Ej. ende-central"
                    className="h-8 font-mono text-xs"
                  />
                </FormField>
              </div>
              <Button
                type="submit"
                size="sm"
                className="w-full sm:w-auto"
                disabled={searchQuery.isFetching}
              >
                {searchQuery.isFetching ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Search className="size-3.5" />
                )}
                Ejecutar búsqueda
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {submittedParams && (
        <Card className="gap-0 border-border/80 py-0">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/70 px-4 py-2.5">
            <CardTitle className="text-xs font-semibold">
              Resultados
              {typeof pagination?.totalItems === "number" && (
                <Badge variant="secondary" className="ml-2 h-5 text-[11px]">
                  {pagination.totalItems} encontrados
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {searchQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
            ) : searchQuery.isError ? (
              <div className="p-4">
                <ErrorAlert message={getApiErrorMessage(searchQuery.error)} />
              </div>
            ) : items.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Search />}
                  title="Sin coincidencias"
                  description="No se encontraron nodos en Alfresco para la consulta AFTS indicada."
                />
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {items.map((node) => (
                  <div
                    key={node.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {node.isFolder ? (
                        <Folder className="size-4 shrink-0 text-amber-500" />
                      ) : (
                        <FileText className="size-4 shrink-0 text-primary" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium">
                            {node.name}
                          </span>
                          <Badge
                            variant="outline"
                            className="h-4 font-mono text-[11px]"
                          >
                            {node.nodeType}
                          </Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {node.path?.name ?? "—"}
                          {node.content
                            ? ` · ${formatBytes(node.content.sizeInBytes)}`
                            : ""}
                          {node.modifiedAt
                            ? ` · ${formatDateTime(node.modifiedAt)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <ActionIconButton
                        label="Copiar ID del nodo"
                        icon={<Copy className="size-3.5" />}
                        onClick={() => void handleCopyId(node.id)}
                      />
                      {node.isFile && (
                        <>
                          <ActionIconButton
                            label="Previsualizar"
                            icon={<Eye className="size-3.5" />}
                            onClick={() =>
                              void openAlfrescoNodeInViewer(node.id).catch((e) =>
                                toast.error(getApiErrorMessage(e)),
                              )
                            }
                          />
                          <ActionIconButton
                            label="Crear enlace compartido"
                            icon={<Link2 className="size-3.5" />}
                            onClick={() => void handleShareNode(node.id, node.name)}
                          />
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
