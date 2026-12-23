import { Tags } from "lucide-react";
import { ErrorAlert, PageContainer } from "@/components/common";
import { DocumentoCodigoPreviewCard } from "@/modules/documentos/components/form/DocumentoCodigoPreviewCard";
import { DocumentoMetadatosDinamicosSection } from "@/modules/documentos/components/form/DocumentoMetadatosDinamicosSection";
import { DocumentoPreviewDialog } from "@/modules/documentos/components/DocumentoPreviewDialog";
import {
  DocumentoClasificacionSection,
  DocumentoFileSection,
  DocumentoFormHeader,
  DocumentoFormSummary,
  DocumentoMetadatosCoraniSection,
} from "@/modules/documentos/components/form";
import type { DocumentoEstado } from "@/modules/documentos/types";
import { type DocumentoFormWorkspaceProps } from "@/modules/documentos/components/documento-form-page/DocumentoFormWorkspaceProps";
import { useDocumentoFormWorkspaceState } from "@/modules/documentos/hooks/documento-form-workspace/useDocumentoFormWorkspaceState";
import { useDocumentoFormWorkspaceActions } from "@/modules/documentos/hooks/documento-form-workspace/useDocumentoFormWorkspaceActions";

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
    dynamicCamposDoc,
    form,
    watchedCodigo,
    watchedEtapa,
    watchedEspecialidad,
    watchedConfidencialidad,
    watchedEstado,
    watchedResponsable,
    watchedMetadatosExtra,
    watchedDescripcion,
    activeTipoCodigo,
    selectedCatalogTipo,
    selectedExpediente,
    linkedFile,
    pageMeta,
    checklist,
    handleSelectFile,
    handleOpenPreview,
  } = m0;
  const { handleSubmitForm } = m1;

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      <DocumentoFormHeader
        meta={pageMeta}
        isSubmitting={isSubmitting}
        canPreview={Boolean(linkedFile.nodeId)}
        onBack={onBack}
        onPreview={handleOpenPreview}
      />

      {submitError && <ErrorAlert message={submitError} />}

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
            <p className="text-[11px] text-muted-foreground">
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
              metadatosExtra={watchedMetadatosExtra}
              selectedFileName={
                selectedFile?.name ?? linkedFile.fileName ?? undefined
              }
            />
          )}

          <DocumentoClasificacionSection
            form={form}
            isEdit={isEdit}
            isSubmitting={isSubmitting}
            targetFolder={targetFolder}
            catalogTipos={catalogTipos}
            selectedCatalogTipo={selectedCatalogTipo}
            expedientes={expedientes}
            descripcionLength={(watchedDescripcion ?? "").length}
          />

          <DocumentoMetadatosCoraniSection
            form={form}
            isSubmitting={isSubmitting}
            siteId={resolvedSiteId}
          />

          <DocumentoMetadatosDinamicosSection
            form={form}
            camposDinamicos={dynamicCamposDoc}
            camposVisibles={folderMetaQuery.data?.camposVisibles}
            camposObligatorios={folderMetaQuery.data?.camposObligatorios}
            isSubmitting={isSubmitting}
            siteId={resolvedSiteId}
          />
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
