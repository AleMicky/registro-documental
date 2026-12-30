import { useState } from "react";
import { ConfirmDialog, ErrorAlert } from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreateRepoFolderMutation,
  useDeleteRepoFolderMutation,
  useUpdateRepoFolderMutation,
} from "../hooks/useNodos";
import type { RepositorioSitio } from "../types/sitios.types";
import { AplicarPlantillaDialog } from "./AplicarPlantillaDialog";
import { CrearCarpetasLoteDialog } from "./CrearCarpetasLoteDialog";
import { FolderFormDialog } from "./FolderFormDialog";
import { NodoContenidoList } from "./NodoContenidoList";
import { SitioCarpetaToolbar } from "./SitioCarpetaToolbar";
import type { CarpetaAccion } from "./SitioFolderContextMenu";
import { type SelectedSiteFolder, SitioFolderTree } from "./SitioFolderTree";

interface SitioCarpetasTabProps {
  sitio: RepositorioSitio;
  onManageAccess: (folder: SelectedSiteFolder) => void;
}

export function SitioCarpetasTab({
  sitio,
  onManageAccess,
}: SitioCarpetasTabProps) {
  const docLibId = sitio.documentLibraryId;
  const rootFolder: SelectedSiteFolder = {
    nodeId: docLibId ?? "",
    name: "documentLibrary",
    label: `Biblioteca (${sitio.title})`,
    canRenameOrDelete: false,
    ancestors: [],
  };

  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSiteFolder>(rootFolder);
  const [folderDialogMode, setFolderDialogMode] = useState<
    "create" | "edit" | null
  >(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [plantillaDialogOpen, setPlantillaDialogOpen] = useState(false);
  const [loteDialogOpen, setLoteDialogOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const createFolderMutation = useCreateRepoFolderMutation();
  const updateFolderMutation = useUpdateRepoFolderMutation();
  const deleteFolderMutation = useDeleteRepoFolderMutation();

  // Único punto de entrada para el menú del árbol y la barra de la carpeta.
  const handleAction = (folder: SelectedSiteFolder, accion: CarpetaAccion) => {
    setSelectedFolder(folder);
    setFormError(null);
    switch (accion) {
      case "crear":
        setFolderDialogMode("create");
        break;
      case "renombrar":
        setFolderDialogMode("edit");
        break;
      case "crear-varias":
        setLoteDialogOpen(true);
        break;
      case "plantilla":
        setPlantillaDialogOpen(true);
        break;
      case "eliminar":
        setDeleteDialogOpen(true);
        break;
      case "copiar-id":
        navigator.clipboard
          .writeText(folder.nodeId)
          .then(() => toast.success("nodeId copiado", folder.nodeId))
          .catch(() => toast.error("No se pudo copiar el nodeId."));
        break;
      case "acl":
        onManageAccess(folder);
    }
  };

  if (!docLibId) {
    return (
      <ErrorAlert message="Este sitio no tiene una biblioteca documental (documentLibrary) inicializada en Alfresco." />
    );
  }

  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
      <SitioFolderTree
        documentLibraryId={docLibId}
        siteTitle={sitio.title}
        selectedNodeId={selectedFolder.nodeId}
        onSelect={setSelectedFolder}
        onAction={handleAction}
      />

      <div className="min-w-0 space-y-3">
        <SitioCarpetaToolbar
          folder={selectedFolder}
          onAction={(accion) => handleAction(selectedFolder, accion)}
        />

        <NodoContenidoList
          folderId={selectedFolder.nodeId}
          folderName={selectedFolder.label}
        />
      </div>

      {plantillaDialogOpen && (
        <AplicarPlantillaDialog
          nodeId={selectedFolder.nodeId}
          folderLabel={selectedFolder.label}
          onClose={() => setPlantillaDialogOpen(false)}
        />
      )}

      {loteDialogOpen && (
        <CrearCarpetasLoteDialog
          nodeId={selectedFolder.nodeId}
          folderLabel={selectedFolder.label}
          onClose={() => setLoteDialogOpen(false)}
        />
      )}

      <FolderFormDialog
        open={folderDialogMode !== null}
        mode={folderDialogMode ?? "create"}
        parentLabel={selectedFolder.label}
        initialName={folderDialogMode === "edit" ? selectedFolder.name : ""}
        initialTitle={folderDialogMode === "edit" ? selectedFolder.title : ""}
        initialDescription={
          folderDialogMode === "edit" ? selectedFolder.description : ""
        }
        isSubmitting={
          createFolderMutation.isPending || updateFolderMutation.isPending
        }
        errorMessage={formError}
        onClose={() => setFolderDialogMode(null)}
        onSubmit={(values) => {
          setFormError(null);
          if (folderDialogMode === "create") {
            createFolderMutation.mutate(
              {
                parentId: selectedFolder.nodeId,
                name: values.name,
                title: values.title,
                description: values.description,
              },
              {
                onSuccess: (created) => {
                  setFolderDialogMode(null);
                  toast.success("Carpeta creada", created.name);
                },
                onError: (err) => setFormError(getApiErrorMessage(err)),
              },
            );
          } else {
            updateFolderMutation.mutate(
              {
                folderId: selectedFolder.nodeId,
                payload: values,
              },
              {
                onSuccess: (updated) => {
                  setFolderDialogMode(null);
                  setSelectedFolder((prev) => ({
                    ...prev,
                    name: updated.name,
                    label: updated.name,
                    title: values.title,
                    description: values.description,
                    modifiedAt: updated.modifiedAt,
                    modifiedBy: updated.modifiedByUser?.displayName,
                  }));
                  toast.success("Carpeta actualizada", updated.name);
                },
                onError: (err) => setFormError(getApiErrorMessage(err)),
              },
            );
          }
        }}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Eliminar carpeta"
        description={`¿Desea enviar la carpeta "${selectedFolder.label}" a la papelera de Alfresco?`}
        confirmLabel="Enviar a papelera"
        isLoading={deleteFolderMutation.isPending}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => {
          deleteFolderMutation.mutate(
            { folderId: selectedFolder.nodeId, permanent: false },
            {
              onSuccess: () => {
                setDeleteDialogOpen(false);
                setSelectedFolder(rootFolder);
                toast.success(
                  "Carpeta enviada a la papelera",
                  selectedFolder.label,
                );
              },
              onError: (err) => {
                setDeleteDialogOpen(false);
                toast.error(getApiErrorMessage(err));
              },
            },
          );
        }}
      />
    </div>
  );
}
