import { Globe, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  EmptyState,
  SearchInput,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useDeleteMetadatoCampoMutation,
  useUpdateMetadatoCampoMutation,
} from "../hooks/useCatalogos";
import {
  type CatMetadatoCampo,
  METADATO_TIPO_DATO_LABELS,
} from "../types/catalogos.types";
import {
  type ActiveStatusFilter,
  CatalogStatusBadge,
  StatusFilterPills,
} from "./CatalogosUi";
import { METADATO_TIPO_DATO_ICONS } from "./metadatos.icons";
import { MetadatoCampoFormDialog } from "./MetadatoCampoFormDialog";

interface GlobalMetadatosSheetProps {
  open: boolean;
  campos: CatMetadatoCampo[];
  onOpenChange: (open: boolean) => void;
}

export function GlobalMetadatosSheet({
  open,
  campos,
  onOpenChange,
}: GlobalMetadatosSheetProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatMetadatoCampo | null>(null);
  const [deleting, setDeleting] = useState<CatMetadatoCampo | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const updateMutation = useUpdateMetadatoCampoMutation();
  const deleteMutation = useDeleteMetadatoCampoMutation();

  const sortedCampos = useMemo(
    () =>
      [...campos].sort(
        (a, b) => a.orden - b.orden || a.etiqueta.localeCompare(b.etiqueta),
      ),
    [campos],
  );

  const activeCount = useMemo(
    () => sortedCampos.filter((c) => c.activo).length,
    [sortedCampos],
  );
  const inactiveCount = sortedCampos.length - activeCount;

  const filteredCampos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedCampos.filter((campo) => {
      if (statusFilter === "ACTIVE" && !campo.activo) return false;
      if (statusFilter === "INACTIVE" && campo.activo) return false;
      if (!q) return true;
      return (
        campo.etiqueta.toLowerCase().includes(q) ||
        campo.clave.toLowerCase().includes(q) ||
        (campo.descripcion ?? "").toLowerCase().includes(q)
      );
    });
  }, [sortedCampos, search, statusFilter]);

  const handleToggleActive = useCallback(
    (campo: CatMetadatoCampo) => {
      setTogglingId(campo.id);
      const nextActive = !campo.activo;
      updateMutation.mutate(
        { id: campo.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive
                ? "Metadato global activado"
                : "Metadato global desactivado",
              campo.etiqueta,
            );
          },
          onError: (err) => {
            toast.error("No se pudo actualizar", getApiErrorMessage(err));
          },
          onSettled: () => setTogglingId(null),
        },
      );
    },
    [updateMutation],
  );

  const handleDelete = () => {
    if (!deleting) return;
    const targetLabel = deleting.etiqueta;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Metadato global eliminado", targetLabel);
        setDeleting(null);
      },
      onError: (err) => {
        toast.error("Error al eliminar metadato", getApiErrorMessage(err));
        setDeleting(null);
      },
    });
  };

  const hasFilters = search.trim().length > 0 || statusFilter !== "ALL";

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-[95vw] flex-col gap-0 p-0 sm:max-w-2xl"
        >
          <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-violet-500/12 text-violet-600 dark:text-violet-400">
                <Globe className="size-4" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-base">
                  Metadatos globales
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Campos transversales que se muestran en todos los documentos,
                  sin importar el tipo documental.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/20 px-5 py-2.5">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar etiqueta o clave..."
                className="w-full sm:w-48 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5"
              />
              <StatusFilterPills
                value={statusFilter}
                onChange={setStatusFilter}
                totalCount={sortedCampos.length}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
              />
            </div>
            <Button
              type="button"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-3.5" />
              Nuevo global
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {filteredCampos.length === 0 ? (
              hasFilters && sortedCampos.length > 0 ? (
                <EmptyState
                  icon={<Globe className="size-6" />}
                  title="Sin metadatos globales coincidentes"
                  description="Ajusta la búsqueda o el filtro de estado."
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("ALL");
                      }}
                    >
                      Limpiar filtros
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Globe className="size-6" />}
                  title="Sin metadatos globales"
                  description="Crea campos globales como Gestión / Año o N° Hoja de Ruta para aplicarlos a todos los documentos."
                  action={
                    <Button
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => {
                        setEditing(null);
                        setFormOpen(true);
                      }}
                    >
                      <Plus className="mr-1.5 size-3.5" />
                      Crear primer metadato global
                    </Button>
                  }
                />
              )
            ) : (
              <div className="space-y-2">
                {filteredCampos.map((campo) => {
                  const Icon = METADATO_TIPO_DATO_ICONS[campo.tipoDato];
                  const isToggling = togglingId === campo.id;
                  return (
                    <div
                      key={campo.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border/80 bg-background px-3 py-2.5 transition-colors hover:bg-muted/20"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <div
                          className={
                            campo.activo
                              ? "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-violet-500/12 text-violet-600 dark:text-violet-400"
                              : "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                          }
                        >
                          <Icon className="size-3.5" />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                              #{campo.orden}
                            </span>
                            <span className="text-xs font-semibold text-foreground">
                              {campo.etiqueta}
                            </span>
                            <code className="rounded bg-muted/70 px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
                              {campo.clave}
                            </code>
                            <CatalogStatusBadge active={campo.activo} />
                          </div>

                          {campo.descripcion && (
                            <p className="text-[11px] text-muted-foreground">
                              {campo.descripcion}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-muted-foreground">
                              {METADATO_TIPO_DATO_LABELS[campo.tipoDato]}
                            </span>
                            {campo.tipoDato === "SELECCION" &&
                              campo.opciones.length > 0 && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type="button"
                                      className="inline-flex cursor-help items-center rounded bg-muted px-1.5 py-0.2 text-[10px] font-medium text-muted-foreground hover:text-foreground"
                                    >
                                      {campo.opciones.length} op.
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs">
                                    <p className="text-[11px]">
                                      {campo.opciones.join(" · ")}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            {campo.obligatorio && (
                              <Badge
                                variant="outline"
                                className="h-4.5 border-destructive/30 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
                              >
                                Req.
                              </Badge>
                            )}
                            {campo.filtrable && (
                              <Badge
                                variant="outline"
                                className="h-4.5 border-sky-500/30 bg-sky-500/10 px-1.5 text-[10px] font-medium text-sky-700 dark:text-sky-400"
                              >
                                Filtro
                              </Badge>
                            )}
                            {campo.visibleEnTabla && (
                              <Badge
                                variant="secondary"
                                className="h-4.5 px-1.5 text-[10px] font-medium"
                              >
                                Tabla
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5 [&_button]:size-7">
                        <ActionIconButton
                          label={
                            campo.activo
                              ? "Desactivar metadato"
                              : "Activar metadato"
                          }
                          icon={<Power className="size-3.5" />}
                          loading={isToggling}
                          disabled={Boolean(togglingId) && !isToggling}
                          onClick={() => handleToggleActive(campo)}
                        />
                        <ActionIconButton
                          label="Editar metadato"
                          icon={<Pencil className="size-3.5" />}
                          onClick={() => {
                            setEditing(campo);
                            setFormOpen(true);
                          }}
                        />
                        <ActionIconButton
                          label="Eliminar metadato"
                          icon={<Trash2 className="size-3.5" />}
                          destructive
                          onClick={() => setDeleting(campo)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <MetadatoCampoFormDialog
        open={formOpen}
        campo={editing}
        lockedScope={{ mode: "global" }}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        title="Eliminar metadato global"
        description={
          deleting
            ? `¿Seguro que deseas eliminar "${deleting.etiqueta}" (${deleting.clave})? Los valores ya guardados en documentos se conservarán.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </>
  );
}
