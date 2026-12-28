import { Tags } from "lucide-react";
import { ErrorAlert, PageContainer } from "@/components/common";
import { DocumentoCodigoPreviewCard } from "@/modules/documentos/components/form/DocumentoCodigoPreviewCard";
import { DocumentoResultado } from "@/modules/documentos/components/form/DocumentoResultado";
import { DocumentoMetadatosSection } from "@/modules/documentos/components/form/DocumentoMetadatosSection";
import { DocumentoPreviewDialog } from "@/modules/documentos/components/DocumentoPreviewDialog";
import {
  DocumentoClasificacionSection,
  DocumentoFileSection,
  DocumentoFormHeader,
  DocumentoFormSummary,
} from "@/modules/documentos/components/form";
import type { DocumentoEstado } from "@/modules/documentos/types";
import { type DocumentoFormWorkspaceProps } from "@/modules/documentos/components/documento-form-page/DocumentoFormWorkspaceProps";
import { useDocumentoFormWorkspaceState } from "@/modules/documentos/hooks/documento-form-workspace/useDocumentoFormWorkspaceState";
import { useDocumentoFormWorkspaceActions } from "@/modules/documentos/hooks/documento-form-workspace/useDocumentoFormWorkspaceActions";
import { SyncPendienteAviso } from "@/modules/documentos/components/SyncPendienteAviso";

export function DocumentoFormWorkspace({
  mode,
  documento,
  catalogItem,
  catalogNodeId,
  targetFolder,
  defaultExpedienteId,
  expedientes,
  onBack,
  onSuccess,
  onEdit,
  onNew,
}: DocumentoFormWorkspaceProps) {
  const m0 = useDocumentoFormWorkspaceState({
    mode,
    documento,
    catalogItem,
    catalogNodeId,
    targetFolder,
    defaultExpedienteId,
    expedientes,
    onBack,
    onSuccess,
    onEdit,
    onNew,
  });
  const m1 = useDocumentoFormWorkspaceActions(
    {
      mode,
      documento,
      catalogItem,
      catalogNodeId,
      targetFolder,
      defaultExpedienteId,
      expedientes,
      onBack,
      onSuccess,
      onEdit,
      onNew,
    },
    m0,
  );
  const {
    isCreate,
    isEdit,
    isCatalog,
    selectedFile,
    fileError,
    submitError,
    previewTarget,
    setPreviewTarget,
    isSubmitting,
    folderMetaQuery,
    resolvedSiteId,
    catalogTipos,
    camposDocQuery,
    form,
    watchedCodigo,
    watchedEtapa,
    watchedEspecialidad,
    watchedConfidencialidad,
    watchedEstado,
    watchedResponsable,
    watchedMetadatosExtra,
    watchedDescripcion,
    watchedFecha,
    activeTipoCodigo,
    selectedCatalogTipo,
    selectedExpediente,
    linkedFile,
    pageMeta,
    checklist,
    handleSelectFile,
    handleOpenPreview,
    camposRellenados,
    resultado,
  } = m0;
  const { handleSubmitForm } = m1;

  if (resultado) {
    return (
      <>
        <DocumentoResultado
          documento={resultado}
          catalogTipos={catalogTipos}
          onPreview={() =>
            setPreviewTarget({
              nodeId: resultado.alfrescoNodeId,
              fileName: resultado.nombreArchivo,
              title: resultado.titulo,
              mimeType: resultado.mimeType,
              tipoDocumental: resultado.tipoDocumental ?? undefined,
            })
          }
          onEdit={() => onEdit(resultado)}
          onNew={isCreate ? onNew : undefined}
          onBack={onBack}
        />
        <DocumentoPreviewDialog
          target={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      </>
    );
  }

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      <DocumentoFormHeader
        meta={pageMeta}
        steps={
          isEdit
            ? undefined
            : [
                {
                  label: "Destino",
                  status: targetFolder ? "done" : "pending",
                },
                { label: "Ficha", status: "current" },
                { label: "Resultado", status: "pending" },
              ]
        }
        isSubmitting={isSubmitting}
        canPreview={Boolean(linkedFile.nodeId)}
        onBack={onBack}
        onPreview={handleOpenPreview}
      />

      {submitError && <ErrorAlert message={submitError} />}

      {documento?.alfrescoSyncPendiente && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/8 px-3.5 py-2.5 text-xs">
          <span className="min-w-0">
            Alfresco no recibió los últimos metadatos de este documento.
          </span>
          <SyncPendienteAviso documentoId={documento.id} />
        </div>
      )}

      {(isCreate || isCatalog) && folderMetaQuery.data && (
        <div className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
          <Tags className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-0.5">
            <p className="font-medium">
              Metadatos por carpeta activos
              {folderMetaQuery.data.inheritedFromName
                ? ` (heredados de "${folderMetaQuery.data.inheritedFromName}")`
                : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              Se precargaron los valores por defecto configurados para esta
              carpeta.
              {folderMetaQuery.data.camposObligatorios.length > 0 &&
                ` Campos obligatorios: ${folderMetaQuery.data.camposObligatorios.length}.`}
            </p>
          </div>
        </div>
      )}

      <form
        id="documento-page-form"
        onSubmit={form.handleSubmit(handleSubmitForm)}
        noValidate
        className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_330px]"
      >
        <div className="min-w-0 space-y-3.5">
          <DocumentoFileSection
            isCreate={isCreate}
            isSubmitting={isSubmitting}
            selectedFile={selectedFile}
            fileError={fileError}
            targetFolder={targetFolder}
            linkedFile={linkedFile}
            onSelectFile={handleSelectFile}
            onPreview={handleOpenPreview}
          />

          {camposRellenados.length > 0 && (
            <p role="status" className="text-xs text-muted-foreground">
              Se completó desde el archivo: {camposRellenados.join(", ")}.
              Revísalo antes de guardar.
            </p>
          )}

          <DocumentoClasificacionSection
            form={form}
            isEdit={isEdit}
            isSubmitting={isSubmitting}
            camposVisibles={folderMetaQuery.data?.camposVisibles ?? []}
            catalogTipos={catalogTipos}
            selectedCatalogTipo={selectedCatalogTipo}
            descripcionLength={(watchedDescripcion ?? "").length}
          >
            <DocumentoMetadatosSection
              form={form}
              campos={camposDocQuery.data ?? []}
              camposVisibles={folderMetaQuery.data?.camposVisibles}
              camposObligatorios={folderMetaQuery.data?.camposObligatorios}
              isSubmitting={isSubmitting}
              siteId={resolvedSiteId}
            />
          </DocumentoClasificacionSection>

          {!isEdit && (
            <DocumentoCodigoPreviewCard
              folderId={targetFolder?.folderId}
              proyectoCodigo={selectedExpediente?.codigo}
              etapaCodigo={watchedEtapa}
              especialidadCodigo={watchedEspecialidad}
              tipoDocumentalCodigo={activeTipoCodigo}
              confidencialidad={watchedConfidencialidad}
              estado={watchedEstado}
              responsable={watchedResponsable}
              fechaDocumento={watchedFecha}
              metadatosExtra={watchedMetadatosExtra}
              selectedFileName={
                selectedFile?.name ?? linkedFile.fileName ?? undefined
              }
            />
          )}
        </div>

        <DocumentoFormSummary
          meta={pageMeta}
          isEdit={isEdit}
          isSubmitting={isSubmitting}
          documento={documento}
          targetFolder={targetFolder}
          selectedExpediente={selectedExpediente}
          selectedCatalogTipo={selectedCatalogTipo}
          activeTipoCodigo={activeTipoCodigo}
          watchedCodigo={watchedCodigo}
          watchedConfidencialidad={watchedConfidencialidad}
          watchedEstado={watchedEstado as DocumentoEstado}
          checklist={checklist}
          onBack={onBack}
        />
      </form>

      <DocumentoPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </PageContainer>
  );
}
