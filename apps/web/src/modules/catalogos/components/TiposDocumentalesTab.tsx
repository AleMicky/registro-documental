import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Clock,
  FileType,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  FormField,
  type DataTableColumnDef,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  useCreateTipoDocumentalMutation,
  useDeleteTipoDocumentalMutation,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
  useUpdateTipoDocumentalMutation,
} from "../hooks/useCatalogos";
import {
  type TipoDocumentalFormValues,
  tipoDocumentalFormSchema,
} from "../schemas/catalogos.schema";
import {
  type CatTipoDocumental,
  DISPOSICION_FINAL_LABELS,
  type DisposicionFinal,
} from "../types/catalogos.types";

function TipoFormBody({
  tipo,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  tipo: CatTipoDocumental | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: TipoDocumentalFormValues) => void;
}) {
  const isEditing = Boolean(tipo);
  const form = useForm<TipoDocumentalFormValues>({
    resolver: zodResolver(tipoDocumentalFormSchema),
    defaultValues: {
      codigo: tipo?.codigo ?? "",
      nombre: tipo?.nombre ?? "",
      prefijoCodigo: tipo?.prefijoCodigo ?? "",
      descripcion: tipo?.descripcion ?? "",
      plazoRetencionAnios:
        tipo?.plazoRetencionAnios !== null &&
        tipo?.plazoRetencionAnios !== undefined
          ? String(tipo.plazoRetencionAnios)
          : "",
      disposicionFinal: tipo?.disposicionFinal ?? "NONE",
      activo: tipo?.activo ?? true,
    },
  });

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Código"
          htmlFor="tipo-codigo"
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id="tipo-codigo"
            placeholder="CONTRATO"
            disabled={isEditing || isSubmitting}
            {...form.register("codigo")}
          />
        </FormField>

        <FormField
          label="Prefijo para correlativo"
          htmlFor="tipo-prefijo"
          hint="Ej. CON generará CON-2026-0001"
          error={form.formState.errors.prefijoCodigo?.message}
        >
          <Input
            id="tipo-prefijo"
            placeholder="CON"
            disabled={isSubmitting}
            {...form.register("prefijoCodigo")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label="Nombre del tipo documental"
            htmlFor="tipo-nombre"
            required
            error={form.formState.errors.nombre?.message}
          >
            <Input
              id="tipo-nombre"
              placeholder="Contrato"
              disabled={isSubmitting}
              {...form.register("nombre")}
            />
          </FormField>
        </div>

        <FormField
          label="Plazo de retención (años)"
          htmlFor="tipo-retencion"
          hint="Dejar vacío si no aplica vencimiento"
          error={form.formState.errors.plazoRetencionAnios?.message}
        >
          <Input
            id="tipo-retencion"
            type="number"
            min={1}
            max={100}
            placeholder="Ej. 10"
            disabled={isSubmitting}
            {...form.register("plazoRetencionAnios")}
          />
        </FormField>

        <FormField
          label="Disposición final"
          error={form.formState.errors.disposicionFinal?.message}
        >
          <Controller
            control={form.control}
            name="disposicionFinal"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Sin definir</SelectItem>
                  <SelectItem value="CONSERVAR">
                    Conservar permanentemente
                  </SelectItem>
                  <SelectItem value="ARCHIVAR">
                    Transferir a archivo histórico
                  </SelectItem>
                  <SelectItem value="ELIMINAR">
                    Eliminar al vencimiento
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label="Descripción"
            htmlFor="tipo-desc"
            error={form.formState.errors.descripcion?.message}
          >
            <Input
              id="tipo-desc"
              placeholder="Alcance de este tipo documental"
              disabled={isSubmitting}
              {...form.register("descripcion")}
            />
          </FormField>
        </div>

        <div className="flex items-center justify-between rounded-md border px-3 py-2 sm:col-span-2">
          <span className="text-sm font-medium">Tipo documental activo</span>
          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isEditing ? "Guardar cambios" : "Crear tipo"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TiposDocumentalesTab() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatTipoDocumental | null>(null);
  const [deleting, setDeleting] = useState<CatTipoDocumental | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const tiposQuery = useTiposDocumentalesQuery(false);
  const alertasQuery = useRetencionAlertasQuery();
  const createMutation = useCreateTipoDocumentalMutation();
  const updateMutation = useUpdateTipoDocumentalMutation();
  const deleteMutation = useDeleteTipoDocumentalMutation();

  const items = tiposQuery.data ?? [];
  const alertas = alertasQuery.data;

  type RetencionAlertaItem = NonNullable<typeof alertas>["items"][number];

  const alertaColumns = useMemo<DataTableColumnDef<RetencionAlertaItem>[]>(
    () => [
      {
        id: "documento",
        accessorFn: (alerta) => `${alerta.codigo ?? ""} ${alerta.titulo}`,
        meta: {
          label: "Documento",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-1.5 text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const alerta = row.original;
          return (
            <>
              {alerta.codigo ? `${alerta.codigo} · ` : ""}
              {alerta.titulo}
            </>
          );
        },
      },
      {
        accessorKey: "tipoDocumental",
        meta: {
          label: "Tipo",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-1.5 text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) =>
          `${row.original.tipoDocumental} (${row.original.plazoRetencionAnios}a)`,
      },
      {
        accessorKey: "fechaVencimiento",
        meta: {
          label: "Vencimiento",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-1.5 text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Vencimiento" />
        ),
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.estadoAlerta === "VENCIDO"
                ? "destructive"
                : "secondary"
            }
            className="text-[10px]"
          >
            {formatDate(row.original.fechaVencimiento)}
          </Badge>
        ),
      },
      {
        accessorKey: "disposicionFinal",
        meta: {
          label: "Disposición",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-1.5 text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disposición" />
        ),
        cell: ({ row }) =>
          row.original.disposicionFinal
            ? DISPOSICION_FINAL_LABELS[row.original.disposicionFinal]
            : "—",
      },
    ],
    [],
  );

  const tipoColumns = useMemo<DataTableColumnDef<CatTipoDocumental>[]>(
    () => [
      {
        accessorKey: "codigo",
        meta: {
          label: "Código",
          cellClassName: "font-mono text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Código" />
        ),
        cell: ({ row }) => row.original.codigo,
      },
      {
        id: "nombre",
        accessorFn: (tipo) => `${tipo.nombre} ${tipo.descripcion ?? ""}`,
        meta: {
          label: "Nombre",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          return (
            <div>
              <div className="font-medium">{tipo.nombre}</div>
              {tipo.descripcion && (
                <div className="text-xs text-muted-foreground">
                  {tipo.descripcion}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "prefijoCodigo",
        meta: {
          label: "Prefijo",
          cellClassName: "font-mono text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Prefijo" />
        ),
        cell: ({ row }) => row.original.prefijoCodigo ?? "—",
      },
      {
        accessorKey: "plazoRetencionAnios",
        meta: {
          label: "Retención",
          cellClassName: "text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Retención" />
        ),
        cell: ({ row }) =>
          row.original.plazoRetencionAnios ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5 text-muted-foreground" />
              {row.original.plazoRetencionAnios} año(s)
            </span>
          ) : (
            "—"
          ),
      },
      {
        accessorKey: "disposicionFinal",
        meta: {
          label: "Disposición final",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disposición final" />
        ),
        cell: ({ row }) =>
          row.original.disposicionFinal
            ? DISPOSICION_FINAL_LABELS[row.original.disposicionFinal]
            : "—",
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <Badge variant={row.original.activo ? "secondary" : "outline"}>
            {row.original.activo ? "Activo" : "Inactivo"}
          </Badge>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const tipo = row.original;
          return (
            <div className="inline-flex items-center gap-1">
              <ActionIconButton
                label="Editar tipo documental"
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(tipo);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar tipo documental"
                icon={<Trash2 className="size-4" />}
                destructive
                onClick={() => setDeleting(tipo)}
              />
            </div>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      {/* Alertas de retención documental */}
      {alertas && (alertas.totalVencidos > 0 || alertas.totalProximos > 0) && (
        <Card className="border-amber-500/40">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-amber-600" />
                <CardTitle className="text-sm">
                  Alertas de retención documental
                </CardTitle>
              </div>
              <div className="flex gap-1.5">
                <Badge variant="destructive" className="text-xs">
                  {alertas.totalVencidos} vencido(s)
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {alertas.totalProximos} próximo(s) (&le; 90 días)
                </Badge>
              </div>
            </div>
            <CardDescription className="text-xs">
              Documentos activos cuyo plazo de retención ha vencido o está por
              cumplirse.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <DataTable
              columns={alertaColumns}
              data={alertas.items}
              getRowId={(alerta) => alerta.documentoId}
              showColumnToggle={false}
              initialPageSize={5}
              pageSizeOptions={[5, 10, 25]}
            />
          </CardContent>
        </Card>
      )}

      <DataTableCard
        title="Tipos Documentales y Políticas de Retención"
        description={`${items.length} tipo(s) configurados`}
        filters={
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setFormError(null);
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 size-4" />
              Nuevo tipo documental
            </Button>
          </div>
        }
        isLoading={tiposQuery.isLoading}
        errorMessage={
          tiposQuery.isError ? getApiErrorMessage(tiposQuery.error) : null
        }
      >
        <DataTable
          columns={tipoColumns}
          data={items}
          getRowId={(tipo) => tipo.id}
          searchable
          searchPlaceholder="Buscar por código, nombre o prefijo..."
          emptyState={
            <EmptyState
              icon={<FileType className="size-10" />}
              title="No hay tipos documentales"
              description="Define tipos documentales con prefijos de numeración y plazos de retención."
            />
          }
        />
      </DataTableCard>

      <Dialog
        open={formOpen}
        onOpenChange={(next) => {
          if (!next && !createMutation.isPending && !updateMutation.isPending) {
            setFormOpen(false);
          }
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar tipo documental" : "Nuevo tipo documental"}
            </DialogTitle>
            <DialogDescription>
              Configura prefijo correlativo y política de retención documental.
            </DialogDescription>
          </DialogHeader>

          {formOpen && (
            <TipoFormBody
              key={editing?.id ?? "new-tipo"}
              tipo={editing}
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              errorMessage={formError}
              onClose={() => setFormOpen(false)}
              onSubmit={(values) => {
                setFormError(null);
                const plazo = values.plazoRetencionAnios
                  ? Number(values.plazoRetencionAnios)
                  : null;
                const disposicion: DisposicionFinal | null =
                  values.disposicionFinal === "NONE"
                    ? null
                    : values.disposicionFinal;

                if (editing) {
                  updateMutation.mutate(
                    {
                      id: editing.id,
                      payload: {
                        nombre: values.nombre,
                        prefijoCodigo: values.prefijoCodigo,
                        descripcion: values.descripcion,
                        plazoRetencionAnios: plazo,
                        disposicionFinal: disposicion,
                        activo: values.activo,
                      },
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        setActionSuccess("Tipo documental actualizado.");
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                } else {
                  createMutation.mutate(
                    {
                      codigo: values.codigo,
                      nombre: values.nombre,
                      prefijoCodigo: values.prefijoCodigo || undefined,
                      descripcion: values.descripcion || undefined,
                      plazoRetencionAnios: plazo,
                      disposicionFinal: disposicion,
                      activo: values.activo,
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        setActionSuccess("Tipo documental creado.");
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                }
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar tipo documental"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}" del catálogo? Los documentos existentes mantendrán su registro.`
            : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              setActionSuccess(`Tipo "${deleting.nombre}" eliminado.`);
              setDeleting(null);
            },
            onError: (err) => {
              setActionError(getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
