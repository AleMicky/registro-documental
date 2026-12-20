import {
  Building2,
  FolderLock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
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
import { SitioMiembrosDialog } from "./SitioMiembrosDialog";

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
  const [formOpen, setFormOpen] = useState(false);
  const [editingSitio, setEditingSitio] = useState<RepositorioSitio | null>(
    null,
  );
  const [membersSitio, setMembersSitio] = useState<RepositorioSitio | null>(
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

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <DataTableCard
        title="Sitios del repositorio"
        description={`${sitios.length} espacio(s) registrados en Alfresco`}
        filters={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar sitio por nombre o identificador..."
              className="sm:max-w-sm"
            />
            <Button
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setFormError(null);
                setEditingSitio(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-2 size-4" />
              Nuevo sitio
            </Button>
          </div>
        }
        isLoading={sitiosQuery.isLoading}
        errorMessage={
          sitiosQuery.isError ? getApiErrorMessage(sitiosQuery.error) : null
        }
      >
        {sitios.length === 0 ? (
          <EmptyState
            icon={<Building2 className="size-10" />}
            title="No hay sitios registrados"
            description="Crea sitios por área o gerencia para organizar bibliotecas documentales y asignar permisos a grupos."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sitio</TableHead>
                <TableHead>Identificador</TableHead>
                <TableHead>Visibilidad</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="w-40 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sitios.map((sitio) => (
                <TableRow key={sitio.id}>
                  <TableCell className="font-medium">{sitio.title}</TableCell>
                  <TableCell>
                    <code className="text-xs text-muted-foreground">
                      {sitio.id}
                    </code>
                  </TableCell>
                  <TableCell>
                    <Badge variant={visibilityBadgeVariant(sitio.visibility)}>
                      {VISIBILITY_LABELS[sitio.visibility] ?? sitio.visibility}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                    {sitio.description || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <ActionIconButton
                        label="Gestionar miembros (grupos y usuarios)"
                        icon={<Users className="size-4" />}
                        onClick={() => {
                          setActionError(null);
                          setMembersSitio(sitio);
                        }}
                      />
                      {sitio.documentLibraryId && onInspectPermissions && (
                        <ActionIconButton
                          label="Gestionar carpetas y permisos ACL"
                          icon={<FolderLock className="size-4" />}
                          onClick={() => onInspectPermissions(sitio)}
                        />
                      )}
                      <ActionIconButton
                        label="Editar sitio"
                        icon={<Pencil className="size-4" />}
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setFormError(null);
                          setEditingSitio(sitio);
                          setFormOpen(true);
                        }}
                      />
                      <ActionIconButton
                        label="Eliminar sitio"
                        icon={<Trash2 className="size-4" />}
                        destructive
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setDeletingSitio(sitio);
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

      <SitioMiembrosDialog
        sitio={membersSitio}
        autoridades={autoridades}
        onClose={() => setMembersSitio(null)}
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
