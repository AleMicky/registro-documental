import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ErrorAlert,
  PageContainer,
  Stepper,
} from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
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
import { CargaMasivaMismoValor } from "../components/carga-masiva/CargaMasivaMismoValor";
import { CargaMasivaResumen } from "../components/carga-masiva/CargaMasivaResumen";
import { CargaMasivaModo } from "../components/carga-masiva/CargaMasivaModo";
import { CargaMasivaVaciar } from "../components/carga-masiva/CargaMasivaVaciar";
import { filasARegistrar } from "../utils/carga-masiva.utils";
import { useBulkDestino } from "../hooks/carga-masiva/useBulkDestino";
import { useBulkSteps } from "../hooks/carga-masiva/useBulkSteps";
import { useBulkMetadatos } from "../hooks/carga-masiva/useBulkMetadatos";
import { useBulkDerived } from "../hooks/carga-masiva/useBulkDerived";
import { useBulkGridInput } from "../hooks/carga-masiva/useBulkGridInput";
import { useBulkGrid } from "../hooks/carga-masiva/useBulkGrid";
import { useBulkRowActions } from "../hooks/carga-masiva/useBulkRowActions";
import { useBulkUpload } from "../hooks/carga-masiva/useBulkUpload";
import type { BulkFilterMode, CargaMasivaLocationState } from "../types";

export function CargaMasivaPage() {
  // Espera el preguardado para abrir en el paso que corresponde.
  const listo = useCargaMasivaStore((s) => s.listo);
  return listo ? (
    <CargaMasivaContenido />
  ) : (
    <PageContainer>
      <p className="text-xs text-muted-foreground">Cargando…</p>
    </PageContainer>
  );
}

function CargaMasivaContenido() {
  const navigate = useNavigate();
  const location = useLocation();

  const locationState = (location.state ??
    null) as CargaMasivaLocationState | null;

  const {
    selectedFolder,
    setSelectedFolder,
    bannerError,
    setBannerError,
    isUploading,
    modo,
  } = useCargaMasivaStore();
  const targetFolder = locationState?.targetFolder;

  // La carpeta de origen no reemplaza la de una carga en curso.
  useEffect(() => {
    if (targetFolder && !useCargaMasivaStore.getState().isUploading) {
      setSelectedFolder(targetFolder);
    }
  }, [targetFolder, setSelectedFolder]);

  const [filterMode, setFilterMode] = useState<BulkFilterMode>("all");
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Carga pedida que espera la confirmación del resumen.
  const [porConfirmar, setPorConfirmar] = useState<
    "pending" | "retry_failed" | null
  >(null);

  const grid = useBulkGrid();
  const { rows, selectedIds, setSelectedIds } = grid;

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
    // Con un lote ya armado se vuelve a la revisión y su avance.
    initialStep: rows.length > 0 ? 3 : targetFolder ? 2 : 1,
    hasRows: rows.length > 0,
  });

  const { folderPermissionsQuery, destinoReason } =
    useBulkDestino(selectedFolder);
  const {
    handleFilesAdded,
    handleCellChange,
    handleApplyValue,
    handleRemoveRow,
    handleRemoveSelected,
    handleClearCompleted,
  } = useBulkRowActions({
    grid,
    setBannerError,
  });
  const { handleFillDown, handlePasteGrid } = useBulkGridInput({
    grid,
    visibleRows,
    columns,
    tipos,
  });
  const { isStopping, runUploadQueue, stopUpload } = useBulkUpload({
    rows,
    errorsMap,
    columns,
    uploadDisabledReason: destinoReason,
  });

  const blockedReason =
    step === 1
      ? destinoReason
      : step === 2
        ? (destinoReason ??
          (rows.length === 0 ? "Agrega al menos un archivo" : null))
        : null;

  const startUpload = (mode: "pending" | "retry_failed") => {
    setPorConfirmar(mode);
    setStep(4);
  };
  const resumen = step === 4 ? porConfirmar : null;
  const volverARevision = () => {
    setPorConfirmar(null);
    setStep(3);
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

      {resumen && (
        <CargaMasivaResumen
          rows={filasARegistrar(rows, errorsMap, resumen)}
          columns={columns}
          tipos={tipos}
          destino={selectedFolder?.displayPath}
          blockedReason={destinoReason}
          onCorrect={volverARevision}
          onConfirm={() => {
            setPorConfirmar(null);
            void runUploadQueue(resumen);
          }}
        />
      )}

      {step >= 3 && !resumen && (
        <CargaMasivaModo
          modo={step === 4 ? "pantalla" : modo}
          puedeCambiar={step === 3 && !isUploading}
          columns={columns}
          tipos={tipos}
        >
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

          <CargaMasivaMismoValor
            columns={columns}
            tipos={tipos}
            selectedCount={selectedIds.size}
            totalCount={rows.length - counts.success}
            disabled={isUploading}
            onApply={handleApplyValue}
          />

          <CargaMasivaSpreadsheet
            rows={visibleRows}
            columns={columns}
            errorsMap={errorsMap}
            selectedIds={selectedIds}
            tipos={tipos}
            isUploading={isUploading}
            onSelectionChange={setSelectedIds}
            onCellChange={handleCellChange}
            onRemoveRow={handleRemoveRow}
            onRemoveSelected={handleRemoveSelected}
            onFillDown={handleFillDown}
            onPasteGrid={handlePasteGrid}
          />
        </CargaMasivaModo>
      )}

      {!resumen && (
        <CargaMasivaNavegacion
          disabled={isUploading}
          blockedReason={blockedReason}
          onBack={
            step === 1
              ? undefined
              : step === 4
                ? volverARevision
                : () => setStep(step === 3 ? 2 : 1)
          }
          onNext={step < 3 ? () => setStep(step === 1 ? 2 : 3) : undefined}
        />
      )}

      <CargaMasivaVaciar
        open={confirmClearAll}
        onClose={() => setConfirmClearAll(false)}
      />
    </PageContainer>
  );
}
