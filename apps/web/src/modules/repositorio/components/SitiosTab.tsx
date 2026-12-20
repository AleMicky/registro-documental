import {
  Building2,
  Check,
  ChevronRight,
  Copy,
  FolderLock,
  Globe,
  Lock,
  Pencil,
  Plus,
  SearchX,
  Shield,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useCreateSitioMutation,
  useDeleteSitioMutation,
  useSitiosQuery,
  useUpdateSitioMutation,
} from "../hooks/useSitios";
import type { RepositorioAutoridadesResponse } from "../types/autoridades.types";
import {
  type AlfrescoSiteVisibility,
  type RepositorioSitio,
  VISIBILITY_LABELS,
} from "../types/sitios.types";
import { SitioFormDialog } from "./SitioFormDialog";
import { SitioMiembrosPanel } from "./SitioMiembrosPanel";

interface SitiosTabProps {
  autoridades: RepositorioAutoridadesResponse | undefined;
  onInspectPermissions?: (site: RepositorioSitio) => void;
}

type VisibilityFilter = "ALL" | AlfrescoSiteVisibility;

const VISIBILITY_FILTERS: Array<{ value: VisibilityFilter; label: string }> = [
  { value: "ALL", label: "Todos" },
  { value: "PRIVATE", label: "Privado" },
  { value: "MODERATED", label: "Moderado" },
  { value: "PUBLIC", label: "Público" },
];

function VisibilityBadge({
  visibility,
  compact = false,
}: {
  visibility: string;
  compact?: boolean;
}) {
  const label = VISIBILITY_LABELS[visibility] ?? visibility;

  if (visibility === "PRIVATE") {
    return (
      <Badge
        variant="outline"
        className={cn(
          "shrink-0 gap-1 border-primary/30 bg-primary/8 font-medium text-primary",
          compact ? "h-4.5 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
        )}
      >
        <Lock className="size-2.5 shrink-0" />
        {label}
      </Badge>
    );
  }

  if (visibility === "MODERATED") {
    return (
      <Badge
        variant="outline"
        className={cn(
          "shrink-0 gap-1 border-amber-500/35 bg-amber-500/10 font-medium text-amber-700 dark:text-amber-400",
          compact ? "h-4.5 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
        )}
      >
        <Shield className="size-2.5 shrink-0" />
        {label}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0 gap-1 border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-400",
        compact ? "h-4.5 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
      )}
    >
      <Globe className="size-2.5 shrink-0" />
      {label}
    </Badge>
  );
}

export function SitiosTab({
  autoridades,
  onInspectPermissions,
}: SitiosTabProps) {
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("ALL");
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSitio, setEditingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [deletingSitio, setDeletingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const sitiosQuery = useSitiosQuery(search);
  const createMutation = useCreateSitioMutation();
  const updateMutation = useUpdateSitioMutation();
  const deleteMutation = useDeleteSitioMutation();

  const allSitios = useMemo(
    () => sitiosQuery.data?.items ?? [],
    [sitiosQuery.data?.items],
  );

  const filteredSitios = useMemo(() => {
    if (visibilityFilter === "ALL") return allSitios;
    return allSitios.filter((s) => s.visibility === visibilityFilter);
  }, [allSitios, visibilityFilter]);

  const selectedSitio =
    filteredSitios.find((s) => s.id === selectedSiteId) ??
    filteredSitios[0] ??
    null;

  const hasActiveFilters = search.trim().length > 0 || visibilityFilter !== "ALL";

  const handleCopyPath = async (siteId: string) => {
    const path = `/Sites/${siteId}`;
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(true);
      toast.success("Ruta copiada al portapapeles", path);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      toast.error("No se pudo copiar la ruta");
    }
  };

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <div className="grid items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[315px_minmax(0,1fr)]">
        {/* Columna izquierda: Directorio de Sitios */}
        <Card className="gap-0 overflow-hidden border-border/80 py-0">
          <CardHeader className="gap-2.5 border-b border-border/70 px-3.5 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-semibold">Sitios</CardTitle>
                <Badge
                  variant="secondary"
                  className="h-5 rounded-full px-1.5 text-[10px] font-medium tabular-nums"
                >
                  {filteredSitios.length}
                </Badge>
              </div>
              <Button
                size="sm"
                className="h-7 shrink-0 gap-1 px-2.5 text-xs"
                onClick={() => {
                  setActionError(null);
                  setFormError(null);
                  setEditingSitio(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-3.5" />
                Nuevo sitio
              </Button>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar por nombre o ID..."
            />

            <div className="flex flex-wrap gap-1">
              {VISIBILITY_FILTERS.map((opt) => {
                const active = visibilityFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVisibilityFilter(opt.value)}
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="max-h-[560px] space-y-1 overflow-y-auto p-2">
            {sitiosQuery.isLoading ? (
              <div className="space-y-1.5 p-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 rounded-lg p-2"
                  >
                    <Skeleton className="size-7 shrink-0 rounded-md" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-2.5 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sitiosQuery.isError ? (
              <div className="p-1">
                <ErrorAlert message={getApiErrorMessage(sitiosQuery.error)} />
              </div>
            ) : filteredSitios.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-3 py-8 text-center">
                <SearchX className="size-5 text-muted-foreground/70" />
                <p className="text-xs text-muted-foreground">
                  {hasActiveFilters
                    ? "No hay sitios que coincidan con el filtro."
                    : "Aún no existen sitios en Alfresco."}
                </p>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      setSearch("");
                      setVisibilityFilter("ALL");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )}
              </div>
            ) : (
              filteredSitios.map((sitio) => {
                const isSelected = selectedSitio?.id === sitio.id;
                return (
                  <button
                    key={sitio.id}
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setSelectedSiteId(sitio.id);
                    }}
                    className={cn(
                      "group relative flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-all",
                      isSelected
                        ? "border-primary/35 bg-primary/8 shadow-2xs"
                        : "border-transparent hover:border-border/60 hover:bg-muted/60",
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-md transition-colors",
                        isSelected
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      <Building2 className="size-3.5" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={cn(
                            "truncate text-xs font-medium",
                            isSelected ? "text-primary" : "text-foreground",
                          )}
                        >
                          {sitio.title}
                        </span>
                        <VisibilityBadge
                          visibility={sitio.visibility}
                          compact
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[10px] text-muted-foreground">
                          {sitio.id}
                        </span>
                        {isSelected && (
                          <ChevronRight className="size-3 shrink-0 text-primary/70" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Columna derecha: Detalle y Miembros del sitio seleccionado */}
        <div className="min-w-0 space-y-3">
          {!selectedSitio ? (
            <Card className="gap-0 border-border/80 py-0">
              <CardContent className="p-6">
                <EmptyState
                  icon={<Building2 />}
                  title={
                    hasActiveFilters
                      ? "Ningún sitio coincide con la búsqueda"
                      : "No hay sitios creados"
                  }
                  description={
                    hasActiveFilters
                      ? "Ajusta o limpia los filtros a la izquierda para seleccionar un sitio."
                      : "Crea un sitio por gerencia o área documental para organizar carpetas y asignar grupos con roles."
                  }
                  action={
                    hasActiveFilters ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSearch("");
                          setVisibilityFilter("ALL");
                        }}
                      >
                        Limpiar filtros
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => {
                          setActionError(null);
                          setFormError(null);
                          setEditingSitio(null);
                          setFormOpen(true);
                        }}
                      >
                        <Plus className="mr-1.5 size-4" />
                        Crear primer sitio
                      </Button>
                    )
                  }
                />
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Hero header del sitio seleccionado */}
              <Card className="gap-0 border-border/80 py-0">
                <CardContent className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Building2 className="size-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
                          {selectedSitio.title}
                        </h3>
                        <VisibilityBadge visibility={selectedSitio.visibility} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={() => void handleCopyPath(selectedSitio.id)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
                            >
                              <span>/Sites/{selectedSitio.id}</span>
                              {copiedPath ? (
                                <Check className="size-3 text-emerald-600" />
                              ) : (
                                <Copy className="size-3 opacity-70" />
                              )}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            Copiar ruta del sitio
                          </TooltipContent>
                        </Tooltip>
                      </div>

                      {selectedSitio.description && (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {selectedSitio.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {selectedSitio.documentLibraryId && onInspectPermissions && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => onInspectPermissions(selectedSitio)}
                      >
                        <FolderLock className="size-3.5" />
                        Carpetas y ACL
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => {
                        setActionError(null);
                        setFormError(null);
                        setEditingSitio(selectedSitio);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="size-3.5" />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/8 hover:text-destructive"
                      onClick={() => {
                        setActionError(null);
                        setDeletingSitio(selectedSitio);
                      }}
                    >
                      <Trash2 className="size-3.5" />
                      Eliminar
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <SitioMiembrosPanel
                key={selectedSitio.id}
                sitio={selectedSitio}
                autoridades={autoridades}
              />
            </>
          )}
        </div>
      </div>

      <SitioFormDialog
        open={formOpen}
        sitio={editingSitio}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        errorMessage={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(payload) => {
          setFormError(null);
          createMutation.mutate(payload, {
            onSuccess: (created) => {
              setFormOpen(false);
              setSelectedSiteId(created.id);
              toast.success(
                "Sitio creado en Alfresco",
                `"${created.title}" (${created.id}) ya está disponible.`,
              );
            },
            onError: (err) => setFormError(getApiErrorMessage(err)),
          });
        }}
        onUpdate={(siteId, payload) => {
          setFormError(null);
          updateMutation.mutate(
            { siteId, payload },
            {
              onSuccess: (updated) => {
                setFormOpen(false);
                toast.success(
                  "Sitio actualizado",
                  `Se guardaron los cambios de "${updated.title}".`,
                );
              },
              onError: (err) => setFormError(getApiErrorMessage(err)),
            },
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingSitio)}
        title="Eliminar sitio en Alfresco"
        description={
          deletingSitio
            ? `¿Desea enviar el sitio "${deletingSitio.title}" (${deletingSitio.id}) y su biblioteca documental a la papelera de Alfresco?`
            : ""
        }
        confirmLabel="Enviar a papelera"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingSitio(null)}
        onConfirm={() => {
          if (!deletingSitio) return;
          deleteMutation.mutate(
            { siteId: deletingSitio.id, permanent: false },
            {
              onSuccess: () => {
                toast.success(
                  "Sitio enviado a la papelera",
                  `"${deletingSitio.title}" puede restaurarse desde la pestaña Papelera.`,
                );
                if (selectedSiteId === deletingSitio.id) {
                  setSelectedSiteId(null);
                }
                setDeletingSitio(null);
              },
              onError: (err) => {
                setActionError(getApiErrorMessage(err));
                setDeletingSitio(null);
              },
            },
          );
        }}
      />
    </div>
  );
}
