import { FolderPlus } from "lucide-react";
import { useState } from "react";
import {
  ConfirmDialog,
  DataTableCard,
  ErrorAlert,
  PageHeader,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import { CreateExpedienteDialog } from "../components/CreateExpedienteDialog";
import { EditExpedienteDialog } from "../components/EditExpedienteDialog";
import { ExpedientesFilters } from "../components/ExpedientesFilters";
import { ExpedientesTable } from "../components/ExpedientesTable";
import {
  useCreateExpedienteMutation,
  useDeleteExpedienteMutation,
  useExpedientesQuery,
  useUpdateExpedienteMutation,
} from "../hooks/useExpedientes";
import type { Expediente, ExpedienteEstado } from "../types/expediente.types";

export function ExpedientesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Expediente | null>(null);
  const [deleting, setDeleting] = useState<Expediente | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const expedientesQuery = useExpedientesQuery({
    page,
    limit: 15,
    search: search.trim() || undefined,
    estado:
      estadoFilter === "ALL" ? undefined : (estadoFilter as ExpedienteEstado),
  });

  const createMutation = useCreateExpedienteMutation();
  const updateMutation = useUpdateExpedienteMutation();
  const deleteMutation = useDeleteExpedienteMutation();

  const items = expedientesQuery.data?.data ?? [];
  const meta = expedientesQuery.data?.meta;

  return (
    <section className="space-y-6">
      <PageHeader
        title="Expedientes"
        description="Administración de expedientes institucionales sincronizados con Alfresco."
        badge={<AlfrescoStatusBadge />}
        actions={
          <Button
            onClick={() => {
              setActionError(null);
              setIsCreateOpen(true);
            }}
          >
            <FolderPlus className="mr-2 size-4" />
            Nuevo expediente
          </Button>
        }
      />

      {actionError && <ErrorAlert message={actionError} />}

      <DataTableCard
        title="Listado de expedientes"
        description={
          meta
            ? `${meta.total} expediente(s) registrado(s)`
            : "Cargando registros..."
        }
        filters={
          <ExpedientesFilters
            search={search}
            estado={estadoFilter}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            onEstadoChange={(value) => {
              setEstadoFilter(value);
              setPage(1);
            }}
          />
        }
        isLoading={expedientesQuery.isLoading}
        errorMessage={
          expedientesQuery.isError
            ? getApiErrorMessage(expedientesQuery.error)
            : null
        }
        meta={meta}
        onPageChange={setPage}
      >
        <ExpedientesTable
          items={items}
          isDeleting={deleteMutation.isPending}
          onEdit={(exp) => {
            setActionError(null);
            setEditing(exp);
          }}
          onDelete={(exp) => {
            setActionError(null);
            setDeleting(exp);
          }}
        />
      </DataTableCard>

      <CreateExpedienteDialog
        open={isCreateOpen}
        isSubmitting={createMutation.isPending}
        onOpenChange={setIsCreateOpen}
        onSubmit={(values) =>
          createMutation.mutate(values, {
            onSuccess: () => {
              setIsCreateOpen(false);
              setActionError(null);
            },
            onError: (error) => setActionError(getApiErrorMessage(error)),
          })
        }
      />

      <EditExpedienteDialog
        expediente={editing}
        isSubmitting={updateMutation.isPending}
        onClose={() => setEditing(null)}
        onSubmit={(id, payload) =>
          updateMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                setEditing(null);
                setActionError(null);
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Eliminar expediente ${deleting?.codigo ?? ""}`}
        description="El expediente será eliminado de PostgreSQL y su carpeta en Alfresco se moverá a la papelera."
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              setActionError(null);
            },
            onError: (error) => {
              setDeleting(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </section>
  );
}
