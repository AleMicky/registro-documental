import { FolderPlus } from "lucide-react";
import { useState } from "react";
import { ErrorAlert, PaginationControls } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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

  const handleDelete = (exp: Expediente) => {
    const confirmed = window.confirm(
      `¿Eliminar el expediente "${exp.codigo}" y mover su carpeta en Alfresco a la papelera?`,
    );
    if (!confirmed) return;

    deleteMutation.mutate(exp.id, {
      onSuccess: () => setActionError(null),
      onError: (error) => setActionError(getApiErrorMessage(error)),
    });
  };

  const items = expedientesQuery.data?.data ?? [];
  const meta = expedientesQuery.data?.meta;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Expedientes
            </h1>
            <AlfrescoStatusBadge />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Administración de expedientes institucionales sincronizados con
            Alfresco.
          </p>
        </div>

        <Button
          onClick={() => {
            setActionError(null);
            setIsCreateOpen(true);
          }}
        >
          <FolderPlus className="mr-2 size-4" />
          Nuevo expediente
        </Button>
      </div>

      {actionError && <ErrorAlert message={actionError} />}

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Listado de expedientes
              </CardTitle>
              <CardDescription>
                {meta
                  ? `${meta.total} expediente(s) registrado(s)`
                  : "Cargando registros..."}
              </CardDescription>
            </div>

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
          </div>
        </CardHeader>

        <CardContent>
          {expedientesQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : expedientesQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(expedientesQuery.error)} />
          ) : (
            <>
              <ExpedientesTable
                items={items}
                isDeleting={deleteMutation.isPending}
                onEdit={(exp) => {
                  setActionError(null);
                  setEditing(exp);
                }}
                onDelete={handleDelete}
              />
              {meta && (
                <PaginationControls meta={meta} onPageChange={setPage} />
              )}
            </>
          )}
        </CardContent>
      </Card>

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
    </section>
  );
}
