import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ConfirmDialog,
  ErrorAlert,
  PageContainer,
  Stepper,
} from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import {
  CargaMasivaDropzone,
  CargaMasivaProgressBar,
  CargaMasivaSpreadsheet,
} from "../components/carga-masiva";
import { CargaMasivaHeader } from "../components/carga-masiva/CargaMasivaHeader";
import { CargaMasivaNavegacion } from "../components/carga-masiva/CargaMasivaNavegacion";
import { CargaMasivaDestino } from "../components/carga-masiva/CargaMasivaDestino";
import { CargaMasivaArchivos } from "../components/carga-masiva/CargaMasivaArchivos";
import { CargaMasivaPendientes } from "../components/carga-masiva/CargaMasivaPendientes";
import { useBulkDestino } from "../hooks/carga-masiva/useBulkDestino";
import { useBulkSteps } from "../hooks/carga-masiva/useBulkSteps";
import { useBulkMetadatos } from "../hooks/carga-masiva/useBulkMetadatos";
import { useBulkDerived } from "../hooks/carga-masiva/useBulkDerived";
import { useBulkGridInput } from "../hooks/carga-masiva/useBulkGridInput";
import { useBulkGrid } from "../hooks/carga-masiva/useBulkGrid";
import { useBulkRowActions } from "../hooks/carga-masiva/useBulkRowActions";
import { useBulkUpload } from "../hooks/carga-masiva/useBulkUpload";
import type {
  BulkFilterMode,
  CargaMasivaLocationState,
  SelectedSpaceFolder,
} from "../types";

export function CargaMasivaPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const locationState = (location.state ??
    null) as CargaMasivaLocationState | null;

  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(
      () => locationState?.targetFolder ?? null,
    );

  const [filterMode, setFilterMode] = useState<BulkFilterMode>("all");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [isUploading, setIsUploading] = useState(false);

  const grid = useBulkGrid(isUploading);
  const { rows, setRows, selectedIds, setSelectedIds } = grid;

  const tiposQuery = useTiposDocumentalesQuery(
    true,
    true,
    selectedFolder?.siteId,
  );

  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);

  const columns = useBulkMetadatos(selectedFolder);
  const { errorsMap, counts, visibleRows } = useBulkDerived({
    rows,
    columns,
    filterMode,
  });

  const { step, steps, setStep } = useBulkSteps({
    initialStep: locationState?.targetFolder ? 2 : 1,
    hasRows: rows.length > 0,
  });

  const { folderPermissionsQuery, destinoReason } =
    useBulkDestino(selectedFolder);
  const {
    handleFilesAdded,
    handleCellChange,
    handleToggleSelectRow,
    handleToggleSelectAllVisible,
    handleRemoveRow,
    handleRemoveSelected,
    handleClearCompleted,
  } = useBulkRowActions({
    grid,
    visibleRows,
    setBannerError,
  });
  const { handleFillDown, handlePasteGrid } = useBulkGridInput({
    grid,
    visibleRows,
    columns,
    tipos,
  });
  const { isStopping, runUploadQueue, stopUpload } = useBulkUpload({
    grid,
    errorsMap,
    columns,
    selectedFolder,
    uploadDisabledReason: destinoReason,
    isUploading,
    setIsUploading,
    setBannerError,
  });

  const blockedReason =
    step === 1
      ? destinoReason
      : step === 2
        ? (destinoReason ??
          (rows.length === 0 ? "Agrega al menos un archivo" : null))
        : null;

  const startUpload = (mode: "pending" | "retry_failed") => {
    setStep(4);
    void runUploadQueue(mode);
  };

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

      <Stepper steps={steps} />

      {step === 1 && (
        <CargaMasivaDestino
          selectedFolder={selectedFolder}
          folderPermissions={folderPermissionsQuery.data}
          isCheckingPermissions={folderPermissionsQuery.isFetching}
          permissionsError={
            folderPermissionsQuery.isError
              ? getApiErrorMessage(folderPermissionsQuery.error)
              : null
          }
          onSelectFolder={setSelectedFolder}
        />
      )}

      {(step === 2 || step === 3) && (
        <p className="text-xs break-words text-muted-foreground">
          Destino:{" "}
          <span className="font-medium text-foreground">
            {selectedFolder?.displayPath}
          </span>
        </p>
      )}

      {step === 2 && (
        <>
          <CargaMasivaDropzone
            compact={rows.length > 0}
            disabled={isUploading}
            onFilesAdded={handleFilesAdded}
          />
          <CargaMasivaArchivos
            rows={rows}
            columns={columns}
            disabled={isUploading}
            onRemove={handleRemoveRow}
          />
        </>
      )}

      {step >= 3 && (
        <>
          <CargaMasivaProgressBar
            totalCount={rows.length}
            pendingCount={counts.pending}
            validationErrorRowsCount={counts.validationErrorRows}
            successCount={counts.success}
            failedCount={counts.failed}
            isUploading={isUploading}
            isStopping={isStopping}
            uploadDisabledReason={destinoReason}
            filterMode={filterMode}
            onFilterModeChange={setFilterMode}
            onStartUpload={() => startUpload("pending")}
            onStopUpload={stopUpload}
            onRetryFailed={() => startUpload("retry_failed")}
            onClearCompleted={handleClearCompleted}
          />

          <CargaMasivaPendientes
            rows={rows}
            columns={columns}
            errorsMap={errorsMap}
            onShowAll={() => setFilterMode("all")}
          />

          <CargaMasivaSpreadsheet
            rows={visibleRows}
            columns={columns}
            errorsMap={errorsMap}
            selectedIds={selectedIds}
            tipos={tipos}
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

      <CargaMasivaNavegacion
        disabled={isUploading}
        blockedReason={blockedReason}
        onBack={
          step === 1
            ? undefined
            : () => setStep(step === 4 ? 3 : step === 3 ? 2 : 1)
        }
        onNext={step < 3 ? () => setStep(step === 1 ? 2 : 3) : undefined}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Vaciar toda la grilla"
        description="Se quitarán todas las filas de la hoja de carga masiva. Los documentos ya registrados permanecerán guardados en el sistema."
        confirmLabel="Vaciar"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          setRows([]);
          setSelectedIds(new Set());
          setBannerError(null);
          setConfirmClearAll(false);
        }}
      />
    </PageContainer>
  );
}
