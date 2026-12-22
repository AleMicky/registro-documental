import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  ErrorAlert,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCamposDocumentoMutations,
  useCamposDocumentoQuery,
} from "../hooks/useCamposDocumento";
import type { CatCampoDocumentoItem } from "../services/campos-documento.service";
import { CampoMetadatoFormDialog } from "./CampoMetadatoFormDialog";
import {
  COMPACT_TABLE_CLASS,
  CatalogStatusBadge,
  CompactCatalogCard,
} from "./CatalogosUi";

export function CamposDocumentoTab() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<CatCampoDocumentoItem | null>(null);
  const query = useCamposDocumentoQuery(false);
  const { update, syncAlfresco, remove } = useCamposDocumentoMutations();

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  return (
    <CompactCatalogCard
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              Campos y Metadatos (Documento y Carpeta)
            </p>
            <p className="text-[11px] text-muted-foreground">
              Catálogo parametrizable de campos dinámicos (texto, select,
              opciones, lista, fecha, número, booleano) sincronizados con
              Alfresco CMM.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => setDialogOpen(true)}
          >
            <Plus className="size-3.5" />
            Nuevo campo
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <Table className={COMPACT_TABLE_CLASS}>
          <TableHeader>
            <TableRow>
              <TableHead>Ámbito</TableHead>
              <TableHead>Clave</TableHead>
              <TableHead>Etiqueta</TableHead>
              <TableHead>Propiedad Alfresco</TableHead>
              <TableHead>Control / Opciones</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(query.data ?? []).map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Badge
                    variant={item.ambito === "CARPETA" ? "secondary" : "outline"}
                    className="h-5 text-[10px]"
                  >
                    {item.ambito}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">{item.clave}</TableCell>
                <TableCell className="text-xs font-medium">
                  {item.etiqueta}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {item.alfrescoPropiedad}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-1">
                    <span>{item.tipoControl}</span>
                    {item.opciones?.length > 0 && (
                      <Badge
                        variant="outline"
                        className="h-4.5 px-1.5 text-[10px] font-normal"
                      >
                        {item.opciones.length} op.
                      </Badge>
                    )}
                    {item.catalogoFuente && (
                      <Badge
                        variant="secondary"
                        className="h-4.5 px-1.5 font-mono text-[10px] font-normal"
                      >
                        {item.catalogoFuente}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <CatalogStatusBadge active={item.activo} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    {!item.esSistema && (
                      <ActionIconButton
                        label="Sincronizar con Alfresco CMM"
                        icon={<RefreshCw className="size-3.5" />}
                        disabled={syncAlfresco.isPending}
                        onClick={() =>
                          syncAlfresco.mutate(item.id, {
                            onSuccess: (res) => {
                              if (res.synced) {
                                toast.success(
                                  "Sincronizado con Alfresco",
                                  res.message,
                                );
                              } else {
                                toast.error(
                                  "Aviso de sincronización",
                                  res.message,
                                );
                              }
                            },
                            onError: (err) =>
                              toast.error(
                                "Error al sincronizar",
                                getApiErrorMessage(err),
                              ),
                          })
                        }
                      />
                    )}
                    <ActionIconButton
                      label="Eliminar campo"
                      icon={<Trash2 className="size-3.5" />}
                      destructive
                      disabled={remove.isPending}
                      onClick={() => setDeleteTarget(item)}
                    />
                    <Switch
                      checked={item.activo}
                      onCheckedChange={(checked) =>
                        update.mutate({
                          id: item.id,
                          payload: { activo: checked },
                        })
                      }
                      disabled={update.isPending}
                      aria-label={`Activar ${item.etiqueta}`}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <CampoMetadatoFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar campo de metadatos?"
        description={`Se quitará el campo "${deleteTarget?.etiqueta ?? ""}" (${deleteTarget?.alfrescoPropiedad ?? ""}) de Catálogos, Repositorio y formularios.`}
        confirmLabel="Eliminar campo"
        variant="destructive"
        isLoading={remove.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          remove.mutate(deleteTarget.id, {
            onSuccess: () => {
              toast.success(
                "Campo eliminado",
                `Se eliminó "${deleteTarget.etiqueta}".`,
              );
              setDeleteTarget(null);
            },
            onError: (err) => {
              toast.error("No se pudo eliminar", getApiErrorMessage(err));
              setDeleteTarget(null);
            },
          });
        }}
      />
    </CompactCatalogCard>
  );
}
