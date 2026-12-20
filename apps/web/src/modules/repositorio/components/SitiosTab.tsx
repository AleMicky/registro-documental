import {
  Building2,
  FolderLock,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  SearchInput,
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
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  useCreateSitioMutation,
  useDeleteSitioMutation,
  useSitiosQuery,
  useUpdateSitioMutation,
} from "../hooks/useRepositorio";
import {
  type RepositorioAutoridadesResponse,
  type RepositorioSitio,
  VISIBILITY_LABELS,
} from "../types/repositorio.types";
import { SitioFormDialog } from "./SitioFormDialog";
import { SitioMiembrosPanel } from "./SitioMiembrosPanel";

interface SitiosTabProps {
  autoridades: RepositorioAutoridadesResponse | undefined;
  onInspectPermissions?: (site: RepositorioSitio) => void;
}

function visibilityBadgeVariant(
  visibility: string,
): "default" | "secondary" | "outline" {
  if (visibility === "PRIVATE") return "default";
  if (visibility === "MODERATED") return "secondary";
  return "outline";
}

export function SitiosTab({
  autoridades,
  onInspectPermissions,
}: SitiosTabProps) {
  const [search, setSearch] = useState("");
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSitio, setEditingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [deletingSitio, setDeletingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const sitiosQuery = useSitiosQuery(search);
  const createMutation = useCreateSitioMutation();
  const updateMutation = useUpdateSitioMutation();
  const deleteMutation = useDeleteSitioMutation();

  const sitios = sitiosQuery.data?.items ?? [];
  const selectedSitio =
    sitios.find((s) => s.id === selectedSiteId) ?? sitios[0] ?? null;

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
        {/* Columna izquierda: Lista compacta de Sitios */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">1. Sitios ({sitios.length})</CardTitle>
                <CardDescription className="text-xs">
                  Elige un espacio para gestionar sus miembros.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="h-7 shrink-0 px-2.5 text-xs"
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setFormError(null);
                  setEditingSitio(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="mr-1 size-3.5" />
                Nuevo
              </Button>
            </div>
            <div className="pt-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar sitio..."
              />
            </div>
          </CardHeader>

          <CardContent className="max-h-[540px] space-y-1 overflow-y-auto p-2">
            {sitiosQuery.isLoading ? (
              <div className="flex items-center gap-2 px-2 py-6 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Cargando sitios...
              </div>
            ) : sitiosQuery.isError ? (
              <ErrorAlert message={getApiErrorMessage(sitiosQuery.error)} />
            ) : sitios.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                No se encontraron sitios.
              </p>
            ) : (
              sitios.map((sitio) => {
                const isSelected = selectedSitio?.id === sitio.id;
                return (
                  <button
                    key={sitio.id}
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setSelectedSiteId(sitio.id);
                    }}
                    className={cn(
                      "flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors",
                      isSelected
                        ? "border-primary/40 bg-primary/10"
                        : "border-transparent hover:bg-muted/70",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex min-w-0 items-center gap-1.5 text-xs font-medium",
                          isSelected && "text-primary",
                        )}
                      >
                        <Building2 className="size-3.5 shrink-0" />
                        <span className="truncate">{sitio.title}</span>
                      </span>
                      <Badge
                        variant={visibilityBadgeVariant(sitio.visibility)}
                        className="shrink-0 px-1.5 py-0 text-[10px]"
                      >
                        {VISIBILITY_LABELS[sitio.visibility] ?? sitio.visibility}
                      </Badge>
                    </div>
                    <span className="truncate pl-5 font-mono text-[10px] text-muted-foreground">
                      {sitio.id}
                    </span>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Columna derecha: Detalle y Miembros del sitio seleccionado */}
        <div className="min-w-0 space-y-3">
          {!selectedSitio ? (
            <Card>
              <CardContent className="py-10">
                <EmptyState
                  icon={<Building2 className="size-9" />}
                  title="No hay sitios creados"
                  description="Crea un sitio por gerencia o área documental para organizar carpetas y asignar grupos con roles."
                />
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="size-4 shrink-0 text-primary" />
                      <h3 className="truncate text-sm font-semibold">
                        {selectedSitio.title}
                      </h3>
                      <Badge
                        variant={visibilityBadgeVariant(
                          selectedSitio.visibility,
                        )}
                        className="text-[10px]"
                      >
                        {VISIBILITY_LABELS[selectedSitio.visibility] ??
                          selectedSitio.visibility}
                      </Badge>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                        /Sites/{selectedSitio.id}
                      </code>
                    </div>
                    {selectedSitio.description && (
                      <p className="text-xs text-muted-foreground">
                        {selectedSitio.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedSitio.documentLibraryId && onInspectPermissions && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => onInspectPermissions(selectedSitio)}
                      >
                        <FolderLock className="mr-1.5 size-3.5" />
                        Carpetas y ACL
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => {
                        setActionError(null);
                        setActionSuccess(null);
                        setFormError(null);
                        setEditingSitio(selectedSitio);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs text-destructive hover:text-destructive"
                      onClick={() => {
                        setActionError(null);
                        setActionSuccess(null);
                        setDeletingSitio(selectedSitio);
                      }}
                    >
                      <Trash2 className="mr-1.5 size-3.5" />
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
              setActionSuccess(
                `Sitio "${created.title}" (${created.id}) creado correctamente en Alfresco.`,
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
                setActionSuccess(
                  `Sitio "${updated.title}" actualizado correctamente.`,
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
                setActionSuccess(
                  `Sitio "${deletingSitio.title}" enviado a la papelera de Alfresco.`,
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
