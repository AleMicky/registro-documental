import {
  ArrowRight,
  Building2,
  Pencil,
  Plus,
  SearchX,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useCreateSitioMutation,
  useDeleteSitioMutation,
  useSitiosQuery,
  useUpdateSitioMutation,
} from "../hooks/useSitios";
import type {
  AlfrescoSiteVisibility,
  RepositorioSitio,
} from "../types/sitios.types";
import { SitioFormDialog } from "./SitioFormDialog";
import { SitioVisibilityBadge } from "./SitioVisibilityBadge";

type VisibilityFilter = "ALL" | AlfrescoSiteVisibility;

const VISIBILITY_FILTERS: Array<{ value: VisibilityFilter; label: string }> = [
  { value: "ALL", label: "Todos" },
  { value: "PRIVATE", label: "Privado" },
  { value: "MODERATED", label: "Moderado" },
  { value: "PUBLIC", label: "Público" },
];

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

  const filteredSitios = useMemo(() => {
    const items = sitiosQuery.data?.items ?? [];
    if (visibilityFilter === "ALL") return items;
    return items.filter((s) => s.visibility === visibilityFilter);
  }, [sitiosQuery.data?.items, visibilityFilter]);

  const hasFilters = search.trim().length > 0 || visibilityFilter !== "ALL";

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Sitios de Alfresco
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Selecciona un sitio para abrir su página dedicada de carpetas,
              ACL, miembros, metadatos, parámetros/correlativos y correo.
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
        </CardHeader>

        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar por nombre o ID..."
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {VISIBILITY_FILTERS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setVisibilityFilter(opt.value)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    visibilityFilter === opt.value
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {sitiosQuery.isLoading ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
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
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredSitios.map((sitio) => (
                <Card
                  key={sitio.id}
                  className="group gap-0 border-border/80 py-0 transition-colors hover:border-primary/40"
                >
                  <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Building2 className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {sitio.title}
                            </p>
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              /Sites/{sitio.id}
                            </p>
                          </div>
                        </div>
                        <SitioVisibilityBadge
                          visibility={sitio.visibility}
                          compact
                        />
                      </div>
                      {sitio.description && (
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {sitio.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          title="Editar sitio"
                          onClick={() => {
                            setFormError(null);
                            setEditingSitio(sitio);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          title="Eliminar sitio"
                          onClick={() => setDeletingSitio(sitio)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>

                      <Button
                        asChild
                        size="sm"
                        variant="secondary"
                        className="h-7 gap-1.5 px-2.5 text-xs"
                      >
                        <Link
                          to={`/repositorio/sitios/${encodeURIComponent(sitio.id)}`}
                        >
                          Configurar sitio
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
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
