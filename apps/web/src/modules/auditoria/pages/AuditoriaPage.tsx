import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  Download,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  PageContainer,
  PageHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useMiAccesoQuery } from "@/modules/seguridad";
import {
  AUDITORIA_ACCIONES,
  AUDITORIA_RECURSO_TIPOS,
  type AuditoriaFilterFormValues,
  auditoriaFilterSchema,
} from "../schemas/auditoria.schema";
import {
  exportAuditoriaCsv,
  listAuditoria,
  type ListAuditoriaParams,
} from "../services/auditoria.service";

const ALL_VALUE = "ALL";

export function AuditoriaPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<
    Omit<ListAuditoriaParams, "page" | "limit">
  >({});
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const form = useForm<AuditoriaFilterFormValues>({
    resolver: zodResolver(auditoriaFilterSchema),
    defaultValues: {
      usuario: "",
      recursoTipo: ALL_VALUE,
      accion: ALL_VALUE,
      desde: "",
      hasta: "",
    },
  });

  const queryParams: ListAuditoriaParams = {
    page,
    limit: 20,
    ...filters,
  };

  const auditoriaQuery = useQuery({
    queryKey: ["auditoria", queryParams],
    queryFn: () => listAuditoria(queryParams),
    enabled: canManageSecurity,
  });

  const handleFilterSubmit = (values: AuditoriaFilterFormValues) => {
    setPage(1);
    setExportError(null);
    setFilters({
      usuario: values.usuario || undefined,
      recursoTipo:
        values.recursoTipo !== ALL_VALUE ? values.recursoTipo : undefined,
      accion: values.accion !== ALL_VALUE ? values.accion : undefined,
      desde: values.desde ? `${values.desde}T00:00:00.000Z` : undefined,
      hasta: values.hasta ? `${values.hasta}T23:59:59.999Z` : undefined,
    });
  };

  const handleReset = () => {
    form.reset({
      usuario: "",
      recursoTipo: ALL_VALUE,
      accion: ALL_VALUE,
      desde: "",
      hasta: "",
    });
    setPage(1);
    setFilters({});
    setExportError(null);
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      await exportAuditoriaCsv(filters);
    } catch (error) {
      setExportError(getApiErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  };

  const items = auditoriaQuery.data?.data ?? [];
  const meta = auditoriaQuery.data?.meta;

  type AuditoriaLogItem = (typeof items)[number];

  const columns = useMemo<DataTableColumnDef<AuditoriaLogItem>[]>(
    () => [
      {
        accessorKey: "createdAt",
        meta: {
          label: "Fecha y hora",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Fecha y hora" />
        ),
        cell: ({ row }) => formatDateTime(row.original.createdAt),
      },
      {
        accessorKey: "usuario",
        meta: {
          label: "Usuario",
          cellClassName: "text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => row.original.usuario,
      },
      {
        accessorKey: "accion",
        meta: { label: "Acción" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Acción" />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="font-mono text-[10px]">
            {row.original.accion}
          </Badge>
        ),
      },
      {
        id: "recurso",
        accessorFn: (log) =>
          `${log.recursoTipo} ${log.recursoNombre ?? log.recursoId ?? ""}`,
        meta: {
          label: "Recurso",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Recurso" />
        ),
        cell: ({ row }) => {
          const log = row.original;
          return (
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-[10px]">
                {log.recursoTipo}
              </Badge>
              <span className="text-xs font-medium">
                {log.recursoNombre ?? log.recursoId ?? "—"}
              </span>
            </div>
          );
        },
      },
      {
        id: "detalle",
        accessorFn: (log) => (log.detalle ? JSON.stringify(log.detalle) : ""),
        enableSorting: false,
        meta: {
          label: "Detalle",
          cellClassName:
            "max-w-xs whitespace-normal break-all font-mono text-[11px] text-muted-foreground",
        },
        header: "Detalle",
        cell: ({ row }) =>
          row.original.detalle ? JSON.stringify(row.original.detalle) : "—",
      },
    ],
    [],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Auditoría Institucional"
        description="Bitácora de trazabilidad sobre documentos, expedientes, seguridad, catálogos, sitios y permisos ACL."
        actions={
          canManageSecurity ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleExportCsv()}
              disabled={isExporting}
            >
              {isExporting ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : (
                <Download className="mr-1.5 size-4" />
              )}
              Exportar CSV
            </Button>
          ) : undefined
        }
      />

      {exportError && <ErrorAlert message={exportError} />}

      {miAccesoQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Verificando permisos de auditoría...
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Acceso restringido</p>
              <p className="text-sm text-muted-foreground">
                Solo cuentas administradoras pueden consultar la bitácora de
                auditoría institucional.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <DataTableCard
          title="Registro de eventos"
          description={
            meta
              ? `${meta.total} evento(s) registrados`
              : "Consultando bitácora..."
          }
          filters={
            <form
              onSubmit={form.handleSubmit(handleFilterSubmit)}
              className="space-y-2.5"
              noValidate
            >
              <div className="grid gap-2 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <Label className="mb-1 block text-xs text-muted-foreground">
                    Usuario
                  </Label>
                  <Input
                    placeholder="Buscar por username..."
                    {...form.register("usuario")}
                  />
                </div>

                <div className="sm:col-span-4">
                  <Label className="mb-1 block text-xs text-muted-foreground">
                    Recurso
                  </Label>
                  <Controller
                    control={form.control}
                    name="recursoTipo"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ALL_VALUE}>
                            Todos los recursos
                          </SelectItem>
                          {AUDITORIA_RECURSO_TIPOS.map((tipo) => (
                            <SelectItem key={tipo} value={tipo}>
                              {tipo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="sm:col-span-4">
                  <Label className="mb-1 block text-xs text-muted-foreground">
                    Acción
                  </Label>
                  <Controller
                    control={form.control}
                    name="accion"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ALL_VALUE}>
                            Todas las acciones
                          </SelectItem>
                          {AUDITORIA_ACCIONES.map((acc) => (
                            <SelectItem key={acc} value={acc}>
                              {acc}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-4">
                  <Label
                    htmlFor="aud-desde"
                    className="mb-1 block text-xs text-muted-foreground"
                  >
                    Desde
                  </Label>
                  <Input
                    id="aud-desde"
                    type="date"
                    {...form.register("desde")}
                  />
                </div>

                <div className="sm:col-span-4">
                  <Label
                    htmlFor="aud-hasta"
                    className="mb-1 block text-xs text-muted-foreground"
                  >
                    Hasta
                  </Label>
                  <Input
                    id="aud-hasta"
                    type="date"
                    {...form.register("hasta")}
                  />
                </div>

                <div className="flex gap-2 sm:col-span-4">
                  <Button type="submit" size="sm" className="h-9 flex-1">
                    <Search className="mr-1.5 size-3.5" />
                    Filtrar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 px-3"
                    onClick={handleReset}
                  >
                    <RotateCcw className="mr-1.5 size-3.5" />
                    Limpiar
                  </Button>
                </div>
              </div>

              {form.formState.errors.hasta?.message && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.hasta.message}
                </p>
              )}
            </form>
          }
          isLoading={auditoriaQuery.isLoading}
          errorMessage={
            auditoriaQuery.isError
              ? getApiErrorMessage(auditoriaQuery.error)
              : null
          }
        >
          <DataTable
            columns={columns}
            data={items}
            getRowId={(log) => log.id}
            serverPagination={
              meta ? { meta, onPageChange: setPage } : undefined
            }
            emptyState={
              <EmptyState
                icon={<ClipboardList className="size-10" />}
                title="Sin eventos registrados"
                description="Las operaciones sobre documentos, expedientes, seguridad y permisos ACL aparecerán registradas aquí."
              />
            }
          />
        </DataTableCard>
      )}
    </PageContainer>
  );
}
