import {
  FolderPlus,
  FolderTree,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTableCard,
  EmptyState,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  useCreateGrupoMutation,
  useDeleteGrupoMutation,
  useGruposQuery,
  useUpdateGrupoMutation,
} from "../hooks/useSeguridad";
import type { SeguridadGrupo, SeguridadRol } from "../types/seguridad.types";
import { flattenGrupos } from "../utils/grupos.util";
import { GrupoDetailDialog } from "./GrupoDetailDialog";
import { GrupoFormDialog } from "./GrupoFormDialog";

interface GruposTabProps {
  availableRoles: SeguridadRol[];
}

export function GruposTab({ availableRoles }: GruposTabProps) {
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGrupo, setEditingGrupo] = useState<SeguridadGrupo | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [managingGrupo, setManagingGrupo] = useState<SeguridadGrupo | null>(
    null,
  );
  const [deletingGrupo, setDeletingGrupo] = useState<SeguridadGrupo | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const gruposQuery = useGruposQuery({
    search: search.trim() || undefined,
  });

  const createMutation = useCreateGrupoMutation();
  const updateMutation = useUpdateGrupoMutation();
  const deleteMutation = useDeleteGrupoMutation();

  const grupos = useMemo(() => gruposQuery.data ?? [], [gruposQuery.data]);
  const flatGrupos = useMemo(() => flattenGrupos(grupos), [grupos]);

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <DataTableCard
        title="Grupos organizacionales"
        description={`${flatGrupos.length} grupo(s) y subgrupo(s) registrados en Keycloak`}
        filters={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar grupo por nombre..."
              className="sm:max-w-sm"
            />
            <Button
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setEditingGrupo(null);
                setDefaultParentId(null);
                setIsFormOpen(true);
              }}
            >
              <Plus className="mr-2 size-4" />
              Nuevo grupo
            </Button>
          </div>
        }
        isLoading={gruposQuery.isLoading}
        errorMessage={
          gruposQuery.isError ? getApiErrorMessage(gruposQuery.error) : null
        }
      >
        {flatGrupos.length === 0 ? (
          <EmptyState
            icon={<FolderTree className="size-10" />}
            title="No hay grupos creados"
            description="Crea grupos por gerencia o unidad para asignar permisos y miembros de forma centralizada."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Ruta jerárquica</TableHead>
                <TableHead>Roles heredados</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flatGrupos.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div
                      className="flex items-center gap-2 font-medium"
                      style={{ paddingLeft: `${item.depth * 20}px` }}
                    >
                      {item.depth > 0 && (
                        <span className="text-xs text-muted-foreground">└</span>
                      )}
                      <span>{item.name}</span>
                      {item.grupo.subGroupCount > 0 && (
                        <Badge variant="secondary" className="text-[10px]">
                          {item.grupo.subGroupCount} subgrupo(s)
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {item.path}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {item.grupo.realmRoles.length > 0 ? (
                        item.grupo.realmRoles.map((roleName) => (
                          <Badge
                            key={roleName}
                            variant="outline"
                            className="font-mono text-[11px]"
                          >
                            {roleName}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Sin roles
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <ActionIconButton
                        label="Gestionar miembros y roles"
                        icon={<Settings2 className="size-4" />}
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setManagingGrupo(item.grupo);
                        }}
                      />
                      <ActionIconButton
                        label="Crear subgrupo"
                        icon={<FolderPlus className="size-4" />}
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setEditingGrupo(null);
                          setDefaultParentId(item.id);
                          setIsFormOpen(true);
                        }}
                      />
                      <ActionIconButton
                        label="Renombrar grupo"
                        icon={<Pencil className="size-4" />}
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setEditingGrupo(item.grupo);
                          setDefaultParentId(null);
                          setIsFormOpen(true);
                        }}
                      />
                      <ActionIconButton
                        label="Eliminar grupo"
                        icon={<Trash2 className="size-4" />}
                        destructive
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setDeletingGrupo(item.grupo);
                        }}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataTableCard>

      <GrupoFormDialog
        open={isFormOpen}
        editingGrupo={editingGrupo}
        defaultParentId={defaultParentId}
        availableGrupos={grupos}
        availableRoles={availableRoles}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) {
            setEditingGrupo(null);
            setDefaultParentId(null);
          }
        }}
        onCreate={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: (created) => {
              setIsFormOpen(false);
              setDefaultParentId(null);
              setActionError(null);
              const alfrescoNote =
                created.alfrescoSynced === true
                  ? " y sincronizado con Alfresco"
                  : created.alfrescoSynced === false
                    ? " (Alfresco no disponible para sincronización automática)"
                    : "";
              setActionSuccess(
                `Grupo "${created.path}" creado en Keycloak${alfrescoNote}.`,
              );
            },
            onError: (error) => setActionError(getApiErrorMessage(error)),
          })
        }
        onUpdate={(id, name) =>
          updateMutation.mutate(
            { id, payload: { name } },
            {
              onSuccess: (updated) => {
                setIsFormOpen(false);
                setEditingGrupo(null);
                setActionError(null);
                const alfrescoNote =
                  updated.alfrescoSynced === true
                    ? " y sincronizado con Alfresco"
                    : updated.alfrescoSynced === false
                      ? " (no se pudo sincronizar en Alfresco)"
                      : "";
                setActionSuccess(
                  `Grupo renombrado a "${updated.name}"${alfrescoNote}.`,
                );
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <GrupoDetailDialog
        grupo={managingGrupo}
        availableRoles={availableRoles}
        onClose={() => setManagingGrupo(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingGrupo)}
        title={`Eliminar grupo ${deletingGrupo?.name ?? ""}`}
        description="El grupo y sus subgrupos serán eliminados de Keycloak y de Alfresco. Los usuarios miembros conservarán sus cuentas pero perderán los permisos heredados de este grupo."
        confirmLabel="Eliminar grupo"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingGrupo(null)}
        onConfirm={() => {
          if (!deletingGrupo) return;
          deleteMutation.mutate(deletingGrupo.id, {
            onSuccess: () => {
              const name = deletingGrupo.name;
              setDeletingGrupo(null);
              setActionError(null);
              setActionSuccess(
                `Grupo "${name}" eliminado de Keycloak y sincronizado en Alfresco.`,
              );
            },
            onError: (error) => {
              setDeletingGrupo(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </div>
  );
}
