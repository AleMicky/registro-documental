import {
  FileText,
  FolderKanban,
  FolderLock,
  FolderPlus,
  MessageSquare,
  Pencil,
  Tag,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { ConfirmDialog, ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreateRepoFolderMutation,
  useDeleteRepoFolderMutation,
  useUpdateRepoFolderMutation,
} from "../hooks/useNodos";
import type { RepositorioAutoridadesResponse } from "../types/autoridades.types";
import type { RepositorioSitio } from "../types/sitios.types";
import { AplicarPlantillaDialog } from "./AplicarPlantillaDialog";
import { FolderFormDialog } from "./FolderFormDialog";
import { NodoComentariosPanel } from "./NodoComentariosPanel";
import { NodoContenidoList } from "./NodoContenidoList";
import { NodoTagsPanel } from "./NodoTagsPanel";
import { SitioFolderAclCard } from "./SitioFolderAclCard";
import { type SelectedSiteFolder, SitioFolderTree } from "./SitioFolderTree";

interface SitioCarpetasTabProps {
  sitio: RepositorioSitio;
  autoridades: RepositorioAutoridadesResponse | undefined;
}

export function SitioCarpetasTab({
  sitio,
  autoridades,
}: SitioCarpetasTabProps) {
  const docLibId = sitio.documentLibraryId;
  const rootFolder: SelectedSiteFolder = {
    nodeId: docLibId ?? "",
    name: "documentLibrary",
    label: `Biblioteca (${sitio.title})`,
    canRenameOrDelete: false,
  };

  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSiteFolder>(rootFolder);
  const [subTab, setSubTab] = useState("contenido");
  const [folderDialogMode, setFolderDialogMode] = useState<
    "create" | "edit" | null
  >(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [plantillaDialogOpen, setPlantillaDialogOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const createFolderMutation = useCreateRepoFolderMutation();
  const updateFolderMutation = useUpdateRepoFolderMutation();
  const deleteFolderMutation = useDeleteRepoFolderMutation();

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
        selectedFolder={selectedFolder}
        onSelect={setSelectedFolder}
        onCreateSubfolder={() => {
          setFormError(null);
          setFolderDialogMode("create");
        }}
      />

      <div className="min-w-0 space-y-3">
        <Card className="gap-0 border-border/80 py-0">
          <CardContent className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {selectedFolder.label}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                nodeId: {selectedFolder.nodeId}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-xs"
                onClick={() => {
                  setFormError(null);
                  setFolderDialogMode("create");
                }}
              >
                <FolderPlus className="size-3.5" />
                Nueva subcarpeta
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-xs"
                onClick={() => setPlantillaDialogOpen(true)}
              >
                <FolderKanban className="size-3.5" />
                Aplicar plantilla
              </Button>
              {selectedFolder.canRenameOrDelete && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => {
                      setFormError(null);
                      setFolderDialogMode("edit");
                    }}
                  >
                    <Pencil className="size-3.5" />
                    Renombrar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/8 hover:text-destructive"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="size-3.5" />
                    Eliminar
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Tabs value={subTab} onValueChange={setSubTab} className="space-y-3">
          <div className="overflow-x-auto pb-0.5">
            <TabsList className="inline-flex h-8.5 w-max gap-0.5 rounded-lg bg-muted/70 p-0.5">
              <TabsTrigger value="contenido" className="gap-1.5 px-2.5 text-xs">
                <FileText className="size-3.5" />
                Contenido
              </TabsTrigger>
              <TabsTrigger value="acl" className="gap-1.5 px-2.5 text-xs">
                <FolderLock className="size-3.5" />
                Permisos ACL
              </TabsTrigger>
              <TabsTrigger value="tags" className="gap-1.5 px-2.5 text-xs">
                <Tag className="size-3.5" />
                Etiquetas
              </TabsTrigger>
              <TabsTrigger
                value="comentarios"
                className="gap-1.5 px-2.5 text-xs"
              >
                <MessageSquare className="size-3.5" />
                Comentarios
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="contenido" className="mt-0">
            <NodoContenidoList
              folderId={selectedFolder.nodeId}
              folderName={selectedFolder.label}
            />
          </TabsContent>

          <TabsContent value="acl" className="mt-0">
            <SitioFolderAclCard
              key={selectedFolder.nodeId}
              nodeId={selectedFolder.nodeId}
              folderLabel={selectedFolder.label}
              autoridades={autoridades}
            />
          </TabsContent>

          <TabsContent value="tags" className="mt-0">
            <NodoTagsPanel
              key={selectedFolder.nodeId}
              nodeId={selectedFolder.nodeId}
            />
          </TabsContent>

          <TabsContent value="comentarios" className="mt-0">
            <NodoComentariosPanel
              key={selectedFolder.nodeId}
              nodeId={selectedFolder.nodeId}
            />
          </TabsContent>
        </Tabs>
      </div>

      {plantillaDialogOpen && (
        <AplicarPlantillaDialog
          nodeId={selectedFolder.nodeId}
          folderLabel={selectedFolder.label}
          onClose={() => setPlantillaDialogOpen(false)}
        />
      )}

      <FolderFormDialog
        open={folderDialogMode !== null}
        mode={folderDialogMode ?? "create"}
        parentLabel={selectedFolder.label}
        initialName={folderDialogMode === "edit" ? selectedFolder.name : ""}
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
