import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ConfirmDialog,
  ErrorAlert,
  PageContainer,
} from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { CargaMasivaAcciones } from "../components/carga-masiva/CargaMasivaAcciones";
import { CargaMasivaCampos } from "../components/carga-masiva/CargaMasivaCampos";
import { CargaMasivaDestino } from "../components/carga-masiva/CargaMasivaDestino";
import { CargaMasivaDestinoActual } from "../components/carga-masiva/CargaMasivaDestinoActual";
import { CargaMasivaFiltros } from "../components/carga-masiva/CargaMasivaFiltros";
import { CargaMasivaHeader } from "../components/carga-masiva/CargaMasivaHeader";
import { CargaMasivaModo } from "../components/carga-masiva/CargaMasivaModo";
import { CargaMasivaPanel } from "../components/carga-masiva/CargaMasivaPanel";
import { CargaMasivaPasoArchivos } from "../components/carga-masiva/CargaMasivaPasoArchivos";
import { CargaMasivaResultado } from "../components/carga-masiva/CargaMasivaResultado";
import { CargaMasivaResumen } from "../components/carga-masiva/CargaMasivaResumen";
import { CargaMasivaRevision } from "../components/carga-masiva/CargaMasivaRevision";
import { CargaMasivaVaciar } from "../components/carga-masiva/CargaMasivaVaciar";
import { useArchivosSoltados } from "../hooks/carga-masiva/useArchivosSoltados";
import { useBulkCarpetas } from "../hooks/carga-masiva/useBulkCarpetas";
import { useBulkDerived } from "../hooks/carga-masiva/useBulkDerived";
import { useBulkDestino } from "../hooks/carga-masiva/useBulkDestino";
import { useBulkGrid } from "../hooks/carga-masiva/useBulkGrid";
import { useBulkGridInput } from "../hooks/carga-masiva/useBulkGridInput";
import { useBulkMetadatos } from "../hooks/carga-masiva/useBulkMetadatos";
import { useBulkRegistro } from "../hooks/carga-masiva/useBulkRegistro";
import { useBulkRowActions } from "../hooks/carga-masiva/useBulkRowActions";
import { useBulkSteps } from "../hooks/carga-masiva/useBulkSteps";
import { useBulkUpload } from "../hooks/carga-masiva/useBulkUpload";
import { useCarpetaDeOrigen } from "../hooks/carga-masiva/useCarpetaDeOrigen";
import type { BulkFilterMode } from "../types";
import { pasoInicial } from "../utils/carga-masiva.utils/pasoInicial";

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
  const {
    selectedFolder,
    setSelectedFolder,
    bannerError,
    setBannerError,
    isUploading,
  } = useCargaMasivaStore();
  const origen = useCarpetaDeOrigen();

  const [filterMode, setFilterMode] = useState<BulkFilterMode>("all");
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const todas = useBulkGrid();
  const { rows, setSelectedIds } = todas;
  const metadatos = useBulkMetadatos(selectedFolder);
  const { columns, columnas, tipos, metadatosReason } = metadatos;
  useBulkCarpetas(todas, columnas);
  const { errorsMap, counts, visibleRows } = useBulkDerived({
    rows,
    columnas,
    filterMode,
  });

  const { porConfirmar, setPorConfirmar, tanda, listas } = useBulkRegistro(
    rows,
    errorsMap,
  );

  // Lo marcado que el filtro oculta no recibe cambios a ciegas.
  const selectedIds = useMemo(
    () =>
      new Set(
        visibleRows
          .filter((r) => todas.selectedIds.has(r.id))
          .map((r) => r.id),
      ),
    [visibleRows, todas.selectedIds],
  );
  const grid = { ...todas, selectedIds };

  const porCorregir = counts.validationErrorRows;
  const { step, steps, irA } = useBulkSteps({
    initialStep: pasoInicial({
      rows,
      isUploading,
      hayDestino: origen.vieneDeCarpeta,
      haySoltados: useCargaMasivaStore.getState().archivosSoltados.length > 0,
    }),
    hasRows: rows.length > 0,
    detalles: [
      undefined,
      rows.length > 0 ? String(rows.length) : undefined,
      porCorregir > 0 && !metadatosReason
        ? `${porCorregir} por corregir`
        : undefined,
    ],
    bloqueado: isUploading,
    onIr: () => setPorConfirmar(null),
  });

  const { folderPermissionsQuery, destinoReason } =
    useBulkDestino(selectedFolder);
  // Sin los campos de la carpeta no se sabe si las filas están completas.
  const registroReason = destinoReason ?? metadatosReason;
  const acciones = useBulkRowActions({ grid, setBannerError });
  useArchivosSoltados(acciones.handleFilesAdded);
  const { handleFillDown, handlePasteGrid } = useBulkGridInput({
    grid,
    visibleRows,
    columns,
    columnas,
  });
  const { isStopping, runUploadQueue, stopUpload } = useBulkUpload({
    rows,
    errorsMap,
    columns,
    uploadDisabledReason: registroReason,
  });

  const blockedReason =
    step === 1
      ? destinoReason
      : step === 2
        ? (destinoReason ??
          (rows.length === 0 ? "Agrega al menos un archivo" : null))
        : registroReason;

  const pedirConfirmacion = (pedida: typeof tanda) => {
    irA(4);
    setPorConfirmar(pedida);
  };
  // Solo se confirma si se perdería algo sin registrar.
  const vaciar = () =>
    rows.every((r) => r.status === "success")
      ? useCargaMasivaStore.getState().vaciar()
      : setConfirmClearAll(true);
  const confirmando = step === 4 && porConfirmar !== null && !isUploading;
  const enRevision = step === 3 || (step === 4 && isUploading);

  return (
    <PageContainer className="flex min-h-[calc(100svh-11rem)] flex-col gap-3.5 space-y-0 sm:space-y-0">
      <CargaMasivaHeader
        rowCount={rows.length}
        isUploading={isUploading}
        onClearAll={vaciar}
        onGoToDocuments={() => navigate("/documentos")}
      />

      {bannerError && (
        <ErrorAlert
          message={bannerError}
          onDismiss={() => setBannerError(null)}
        />
      )}

      <CargaMasivaPanel
        steps={steps}
        destino={
          step > 1 &&
          selectedFolder && (
            <CargaMasivaDestinoActual
              folder={selectedFolder}
              onChange={step < 4 ? () => irA(1) : undefined}
            />
          )
        }
        acciones={
          <CargaMasivaAcciones
            step={step}
            blockedReason={blockedReason}
            isUploading={isUploading}
            isStopping={isStopping}
            listas={listas.length}
            incompletas={porCorregir}
            esReintento={tanda === "retry_failed"}
            confirmando={confirmando}
            onIr={irA}
            onRegistrar={() => pedirConfirmacion(tanda)}
            onConfirmar={() => {
              setPorConfirmar(null);
              setFilterMode("all");
              void runUploadQueue(tanda);
            }}
            onDetener={stopUpload}
          />
        }
      >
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

        {step === 2 && (
          <CargaMasivaPasoArchivos
            rows={rows}
            columns={columns}
            tipos={tipos}
            onAdd={acciones.handleFilesAdded}
            onRemove={acciones.handleRemoveRow}
          />
        )}

        {enRevision && (
          <CargaMasivaCampos
            motivo={isUploading ? null : metadatosReason}
            error={metadatos.metadatosError}
            onReintentar={metadatos.reintentarMetadatos}
          >
            <CargaMasivaModo
              soloLectura={isUploading}
              columnas={columnas}
              filtros={
                <CargaMasivaFiltros
                  totalCount={rows.length}
                  counts={counts}
                  value={filterMode}
                  onChange={setFilterMode}
                />
              }
            >
              <CargaMasivaRevision
                rows={rows}
                visibleRows={visibleRows}
                columns={columns}
                errorsMap={errorsMap}
                selectedIds={selectedIds}
                tipos={tipos}
                isUploading={isUploading}
                registradas={counts.success}
                onShowAll={() => setFilterMode("all")}
                onClearCompleted={acciones.handleClearCompleted}
                onApplyValue={acciones.handleApplyValue}
                onSelectionChange={setSelectedIds}
                onCellChange={acciones.handleCellChange}
                onRemoveRow={acciones.handleRemoveRow}
                onRemoveSelected={acciones.handleRemoveSelected}
                onFillDown={handleFillDown}
                onPasteGrid={handlePasteGrid}
              />
            </CargaMasivaModo>
          </CargaMasivaCampos>
        )}

        {confirmando && (
          <CargaMasivaResumen
            rows={listas}
            columns={columns}
            tipos={tipos}
            incompletas={porCorregir}
          />
        )}

        {step === 4 && !confirmando && !isUploading && (
          <CargaMasivaResultado
            rows={rows}
            folder={selectedFolder}
            onCorregir={() => irA(3)}
            onReintentar={() => pedirConfirmacion("retry_failed")}
            onOtroLote={vaciar}
          />
        )}
      </CargaMasivaPanel>

      <CargaMasivaVaciar
        open={confirmClearAll}
        onClose={() => setConfirmClearAll(false)}
      />
      <ConfirmDialog
        open={origen.porDecidir !== null}
        title="¿A qué carpeta va este lote?"
        description={`Tienes un lote sin terminar hacia «${selectedFolder?.displayPath}» y llegaste desde «${origen.porDecidir?.displayPath}».`}
        confirmLabel="Cambiar a la nueva"
        cancelLabel="Mantener la actual"
        variant="default"
        onConfirm={origen.cambiar}
        onCancel={origen.mantener}
      />
    </PageContainer>
  );
}
