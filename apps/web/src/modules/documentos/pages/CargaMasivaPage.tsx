import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import {
  CargaMasivaDropzone,
  CargaMasivaProgressBar,
  CargaMasivaSpreadsheet,
  CargaMasivaToolbar,
} from "../components/carga-masiva";
import { CargaMasivaHeader } from "../components/carga-masiva/CargaMasivaHeader";
import { CargaMasivaMetadatos } from "../components/carga-masiva/CargaMasivaMetadatos";
import { useBulkMetadatos } from "../hooks/carga-masiva/useBulkMetadatos";
import { useBulkCsv } from "../hooks/carga-masiva/useBulkCsv";
import { useBulkDerived } from "../hooks/carga-masiva/useBulkDerived";
import { useBulkGridInput } from "../hooks/carga-masiva/useBulkGridInput";
import { useBulkHistory } from "../hooks/carga-masiva/useBulkHistory";
import { useBulkRowActions } from "../hooks/carga-masiva/useBulkRowActions";
import { useBulkUpload } from "../hooks/carga-masiva/useBulkUpload";
import type {
  BulkDefaults,
  BulkDestinationMode,
  BulkFilterMode,
  CargaMasivaLocationState,
  SelectedSpaceFolder,
} from "../types";

export function CargaMasivaPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const locationState = (location.state ??
    null) as CargaMasivaLocationState | null;

  const [destinationMode, setDestinationMode] = useState<BulkDestinationMode>(
    () => (locationState?.targetFolder ? "folder" : "expediente"),
  );
  const [commonExpedienteId, setCommonExpedienteId] = useState<string>(
    () => locationState?.expedienteId ?? "",
  );
  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(
      () => locationState?.targetFolder ?? null,
    );

  const [defaults, setDefaults] = useState<BulkDefaults>({
    tipoDocumental: "",
    confidencialidad: "",
    comment: "",
    metadatos: {},
  });

  const [filterMode, setFilterMode] = useState<BulkFilterMode>("all");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [isUploading, setIsUploading] = useState(false);

  const grid = useBulkHistory(isUploading);
  const {
    rows,
    setRows,
    history,
    selectedIds,
    setSelectedIds,
    pushUndoSnapshot,
    handleUndo,
  } = grid;

  const expedientesQuery = useExpedientesSelectorQuery();
  const tiposQuery = useTiposDocumentalesQuery(true);

  const folderPermissionsQuery = useAlfrescoFolderPermissions(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
    destinationMode === "folder",
  );

  const expedientes = useMemo(
    () => expedientesQuery.data?.data ?? [],
    [expedientesQuery.data?.data],
  );
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);

  const { columns, errorsMap, counts, visibleRows } = useBulkDerived({
    rows,
    expedientes,
    destinationMode,
    filterMode,
  });

  const metadatos = useBulkMetadatos(defaults, destinationMode, selectedFolder);
  const faltantes = metadatos.faltantes.join(", ");

  const uploadDisabledReason = useMemo(() => {
    if (destinationMode === "folder") {
      if (!selectedFolder) return "Seleccione una carpeta destino en Alfresco";
      if (folderPermissionsQuery.isFetching) {
        return "Verificando permisos de carpeta...";
      }
      if (folderPermissionsQuery.isError) {
        return "No se pudieron verificar los permisos de la carpeta";
      }
      if (!folderPermissionsQuery.data?.canUpload) {
        return (
          folderPermissionsQuery.data?.reason ||
          "Sin permiso de carga en la carpeta seleccionada"
        );
      }
    }
    if (faltantes) return `Completa los metadatos del lote: ${faltantes}`;
    return null;
  }, [
    faltantes,
    destinationMode,
    folderPermissionsQuery.data?.canUpload,
    folderPermissionsQuery.data?.reason,
    folderPermissionsQuery.isError,
    folderPermissionsQuery.isFetching,
    selectedFolder,
  ]);

  const {
    handleFilesAdded,
    handleCellChange,
    handleApplyDefaults,
    handleToggleSelectRow,
    handleToggleSelectAllVisible,
    handleRemoveRow,
    handleRemoveSelected,
    handleClearCompleted,
  } = useBulkRowActions({
    grid,
    visibleRows,
    defaults,
    destinationMode,
    commonExpedienteId,
    setBannerError,
  });
  const { handleFillDown, handlePasteGrid } = useBulkGridInput({
    grid,
    visibleRows,
    columns,
    tipos,
    expedientes,
  });
  const { handleExportCsv, handleImportCsvFile } = useBulkCsv({
    grid,
    columns,
    tipos,
    expedientes,
  });
  const { isStopping, runUploadQueue, stopUpload } = useBulkUpload({
    grid,
    errorsMap,
    defaults,
    metadatosPayload: metadatos.payload,
    destinationMode,
    commonExpedienteId,
    selectedFolder,
    uploadDisabledReason,
    isUploading,
    setIsUploading,
    setBannerError,
  });

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      <CargaMasivaHeader
        rowCount={rows.length}
        isUploading={isUploading}
        onClearAll={() => setConfirmClearAll(true)}
        onGoToDocuments={() => navigate("/documentos")}
      />

      {bannerError && (
        <ErrorAlert
          message={bannerError}
          onDismiss={() => setBannerError(null)}
        />
      )}

      {/* Configuración de destino, valores por defecto y CSV */}
      <CargaMasivaToolbar
        destinationMode={destinationMode}
        commonExpedienteId={commonExpedienteId}
        selectedFolder={selectedFolder}
        folderPermissions={folderPermissionsQuery.data}
        isCheckingPermissions={folderPermissionsQuery.isFetching}
        permissionsError={
          folderPermissionsQuery.isError
            ? getApiErrorMessage(folderPermissionsQuery.error)
            : null
        }
        defaults={defaults}
        expedientes={expedientes}
        tipos={tipos}
        hasRows={rows.length > 0}
        selectedCount={selectedIds.size}
        canUndo={history.length > 0}
        isUploading={isUploading}
        onDestinationModeChange={setDestinationMode}
        onCommonExpedienteChange={setCommonExpedienteId}
        onSelectFolder={setSelectedFolder}
        onDefaultsChange={setDefaults}
        onApplyDefaults={handleApplyDefaults}
        onExportCsv={handleExportCsv}
        onImportCsvFile={handleImportCsvFile}
        onUndo={handleUndo}
      />

      <CargaMasivaMetadatos
        metadatos={metadatos}
        tipoDocumental={defaults.tipoDocumental}
        disabled={isUploading}
        onChange={(clave, value) =>
          setDefaults((prev) => ({
            ...prev,
            metadatos: { ...prev.metadatos, [clave]: value },
          }))
        }
      />

      {rows.length === 0 ? (
        <CargaMasivaDropzone
          disabled={isUploading}
          onFilesAdded={handleFilesAdded}
        />
      ) : (
        <>
          <CargaMasivaDropzone
            compact
            disabled={isUploading}
            onFilesAdded={handleFilesAdded}
          />

          <CargaMasivaProgressBar
            totalCount={rows.length}
            pendingCount={counts.pending}
            validationErrorRowsCount={counts.validationErrorRows}
            successCount={counts.success}
            failedCount={counts.failed}
            isUploading={isUploading}
            isStopping={isStopping}
            uploadDisabledReason={uploadDisabledReason}
            filterMode={filterMode}
            onFilterModeChange={setFilterMode}
            onStartUpload={() => void runUploadQueue("pending")}
            onStopUpload={stopUpload}
            onRetryFailed={() => void runUploadQueue("retry_failed")}
            onClearCompleted={handleClearCompleted}
          />

          <CargaMasivaSpreadsheet
            rows={visibleRows}
            columns={columns}
            errorsMap={errorsMap}
            selectedIds={selectedIds}
            tipos={tipos}
            expedientes={expedientes}
            isUploading={isUploading}
            onToggleSelectRow={handleToggleSelectRow}
            onToggleSelectAllVisible={handleToggleSelectAllVisible}
            onCellChange={handleCellChange}
            onRemoveRow={handleRemoveRow}
            onRemoveSelected={handleRemoveSelected}
            onFillDown={handleFillDown}
            onPasteGrid={handlePasteGrid}
          />
        </>
      )}

      <ConfirmDialog
        open={confirmClearAll}
        title="Vaciar toda la grilla"
        description="Se quitarán todas las filas de la hoja de carga masiva. Los documentos ya registrados permanecerán guardados en el sistema."
        confirmLabel="Vaciar"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          pushUndoSnapshot(rows);
          setRows([]);
          setSelectedIds(new Set());
          setBannerError(null);
          setConfirmClearAll(false);
        }}
      />
    </PageContainer>
  );
}
