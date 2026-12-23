import { Building2, Plus, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useCreateSitioMutation,
  useDeleteSitioMutation,
  useSitiosQuery,
  useUpdateSitioMutation,
} from "@/modules/repositorio/hooks/useSitios";
import type { RepositorioSitio } from "@/modules/repositorio/types/sitios.types";
import { SitioFormDialog } from "@/modules/repositorio/components/SitioFormDialog";
import {
  type VisibilityFilter,
  VISIBILITY_FILTERS,
} from "@/modules/repositorio/components/sitios-directorio-tab/SitiosDirectorioTab.shared";
import { SitiosDirectorioCardContent } from "@/modules/repositorio/components/sitios-directorio-tab/SitiosDirectorioCardContent";

export function SitiosDirectorioTab() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editingSitio, setEditingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [deletingSitio, setDeletingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const sitiosQuery = useSitiosQuery(search);
  const createMutation = useCreateSitioMutation();
  const updateMutation = useUpdateSitioMutation();
  const deleteMutation = useDeleteSitioMutation();

  const allSitios = sitiosQuery.data?.items ?? [];
  const filteredSitios = useMemo(() => {
    if (visibilityFilter === "ALL") return allSitios;
    return allSitios.filter((s) => s.visibility === visibilityFilter);
  }, [allSitios, visibilityFilter]);

  const hasFilters = search.trim().length > 0 || visibilityFilter !== "ALL";

  return (
    <div className="min-w-0 space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">
              Directorio de Sitios Alfresco
            </h2>
            <p className="text-xs text-muted-foreground">
              Abre un sitio para administrar sus carpetas, ACL, miembros,
              metadatos, parámetros/correlativos y notificaciones.
            </p>
          </div>
          <Button
            size="sm"
            className="h-8 shrink-0 gap-1.5 text-xs"
            onClick={() => {
              setFormError(null);
              setEditingSitio(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-3.5" />
            Nuevo sitio
          </Button>
        </div>

        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="w-full sm:max-w-xs">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar por nombre o ID..."
              />
            </div>

            <div
              role="group"
              aria-label="Filtrar por visibilidad"
              className="inline-flex h-8 items-center gap-0.5 rounded-md border border-border/80 bg-muted/45 p-0.5"
            >
              {VISIBILITY_FILTERS.map((opt) => {
                const active = visibilityFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVisibilityFilter(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex h-full items-center rounded-sm px-2.5 text-[11px] font-medium transition-all",
                      active
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {sitiosQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-36 w-full rounded-xl" />
              ))}
            </div>
          ) : sitiosQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(sitiosQuery.error)} />
          ) : filteredSitios.length === 0 ? (
            <EmptyState
              icon={hasFilters ? <SearchX /> : <Building2 />}
              title={
                hasFilters
                  ? "Ningún sitio coincide con los filtros"
                  : "Aún no existen sitios en Alfresco"
              }
              description={
                hasFilters
                  ? "Ajusta la búsqueda o limpia los filtros."
                  : "Crea el primer sitio por gerencia o proyecto para administrar sus carpetas, miembros y parámetros."
              }
              action={
                hasFilters ? (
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
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredSitios.map((sitio) => (
                <Card
                  key={sitio.id}
                  className="group min-w-0 gap-0 overflow-hidden border-border/80 py-0 transition-all hover:border-primary/40 hover:shadow-sm"
                >
                  <SitiosDirectorioCardContent
                    sitio={sitio}
                    setFormError={setFormError}
                    setEditingSitio={setEditingSitio}
                    setFormOpen={setFormOpen}
                    setDeletingSitio={setDeletingSitio}
                  />
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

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
              toast.success("Sitio creado en Alfresco", created.title);
              navigate(`/repositorio/sitios/${encodeURIComponent(created.id)}`);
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
                toast.success("Sitio actualizado", updated.title);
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
            ? `¿Desea enviar el sitio "${deletingSitio.title}" (${deletingSitio.id}) a la papelera de Alfresco?`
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
                  deletingSitio.title,
                );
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
