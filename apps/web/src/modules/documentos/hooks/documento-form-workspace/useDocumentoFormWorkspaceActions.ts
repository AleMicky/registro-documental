import { getApiErrorMessage } from "@/lib/api";
import { previewCodigoDinamico } from "@/modules/documentos/services/codificacion.service";
import { findMissingFolderRequiredFields } from "@/modules/documentos/components/form/carpeta-defaults.util";
import {
  focusElementById,
  NONE_VALUE,
} from "@/modules/documentos/components/form";
import { type DocumentoFichaFormValues } from "@/modules/documentos/schemas";
import type {
  DocumentoConfidencialidad,
} from "@/modules/documentos/types";
import { type DocumentoFormWorkspaceProps } from "@/modules/documentos/components/documento-form-page/DocumentoFormWorkspaceProps";
import { useDocumentoFormWorkspaceState } from "@/modules/documentos/hooks/documento-form-workspace/useDocumentoFormWorkspaceState";

export function useDocumentoFormWorkspaceActions(
  { documento, targetFolder, onSuccess }: DocumentoFormWorkspaceProps,
  m0: ReturnType<typeof useDocumentoFormWorkspaceState>,
) {
  const {
    isCreate,
    isEdit,
    isCatalog,
    selectedFile,
    setFileError,
    setSubmitError,
    createMutation,
    updateMutation,
    catalogarMutation,
    folderMetaQuery,
    camposDocQuery,
    selectedExpediente,
    linkedFile,
    checklist,
    setResultado,
    setRevision,
  } = m0;
  const handleSubmitForm = async (
    values: DocumentoFichaFormValues,
    confirmado = false,
  ) => {
    setSubmitError(null);

    if (isCreate && !selectedFile) {
      setFileError("Seleccione o arrastre un archivo para continuar.");
      focusElementById("doc-file-dropzone");
      return;
    }

    const folderRequired = folderMetaQuery.data?.camposObligatorios ?? [];
    if ((isCreate || isCatalog) && folderRequired.length > 0) {
      const missingFields = findMissingFolderRequiredFields(
        values,
        folderRequired,
        camposDocQuery.data ?? [],
      );
      if (missingFields.length > 0) {
        setSubmitError(
          `Esta carpeta exige completar los siguientes metadatos obligatorios: ${missingFields.join(", ")}.`,
        );
        return;
      }
    }

    if (isEdit) {
      const pendientes = checklist.filter((item) => !item.done);
      if (pendientes.length > 0) {
        setSubmitError(
          `Completa los campos obligatorios antes de guardar: ${pendientes.map((item) => item.label).join(", ")}.`,
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }

    setFileError(null);

    const tipoDocumental =
      values.tipoDocumental && values.tipoDocumental !== NONE_VALUE
        ? values.tipoDocumental
        : undefined;
    const confidencialidad =
      values.confidencialidad && values.confidencialidad !== NONE_VALUE
        ? (values.confidencialidad as DocumentoConfidencialidad)
        : undefined;
    const expedienteId =
      !targetFolder && values.expedienteId && values.expedienteId !== NONE_VALUE
        ? values.expedienteId
        : undefined;

    const especialidadCodigo =
      values.especialidadCodigo && values.especialidadCodigo !== NONE_VALUE
        ? values.especialidadCodigo
        : undefined;
    const etapaCodigo =
      values.etapaCodigo && values.etapaCodigo !== NONE_VALUE
        ? values.etapaCodigo
        : undefined;
    const reviso = (values.revisoTexto ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const proyectosRelacionados = (values.proyectosRelacionadosTexto ?? "")
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    const cleanExtra: Record<string, string> = {};
    for (const [k, raw] of Object.entries(values.metadatosExtra ?? {})) {
      const trimmed = raw.trim();
      if (trimmed) cleanExtra[k] = trimmed;
    }

    if (!isEdit && !confirmado) {
      // Sin código no se registra: se avisa antes de pasar al resumen.
      const previo = await previewCodigoDinamico(
        {
          ...cleanExtra,
          proyectoCodigo:
            selectedExpediente?.codigo ?? cleanExtra.proyectoCodigo,
          etapaCodigo,
          especialidadCodigo,
          tipoDocumental,
          confidencialidad,
          responsable: values.responsable?.trim() || undefined,
          fechaDocumento: values.fechaNoIdentificada
            ? undefined
            : values.fechaDocumento || undefined,
        },
        { folderId: targetFolder?.folderId },
      ).catch(() => null); // Si no responde, la API lo valida al guardar.

      if (previo && !previo.listoParaGenerar) {
        setSubmitError(
          `El código es obligatorio. Para generarlo faltan: ${previo.faltantes.join(", ")}.`,
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // Primero se muestra el resumen; se guarda al confirmarlo.
      setRevision(values);
      return;
    }

    // Metadatos comunes a subir un archivo y a catalogar uno existente.
    const ficha = {
      titulo: values.titulo,
      codigoOrigen: values.codigoOrigen?.trim() || undefined,
      tipoDocumental,
      especialidadCodigo,
      etapaCodigo,
      confidencialidad,
      expedienteId,
      descripcion: values.descripcion.trim() || undefined,
      fechaDocumento: values.fechaNoIdentificada
        ? undefined
        : values.fechaDocumento || undefined,
      fechaNoIdentificada: values.fechaNoIdentificada ?? false,
      responsable: values.responsable?.trim() || undefined,
      elaboro: values.elaboro?.trim() || undefined,
      reviso: reviso.length ? reviso : undefined,
      aprobo: values.aprobo?.trim() || undefined,
      evidenciaAprobacion: values.evidenciaAprobacion?.trim() || undefined,
      palabrasClave: values.palabrasClave?.length
        ? values.palabrasClave
        : undefined,
      proyectosRelacionados: proyectosRelacionados.length
        ? proyectosRelacionados
        : undefined,
      metadatosExtra:
        Object.keys(cleanExtra).length > 0 ? cleanExtra : undefined,
    };

    if (isCreate && selectedFile) {
      createMutation.mutate(
        {
          ...ficha,
          file: selectedFile,
          proyectoCodigo: targetFolder ? selectedExpediente?.codigo : undefined,
          parentFolderId: targetFolder?.folderId,
        },
        {
          onSuccess: setResultado,
          onError: (err) => setSubmitError(getApiErrorMessage(err)),
        },
      );
      return;
    }

    if (isEdit && documento) {
      updateMutation.mutate(
        {
          id: documento.id,
          payload: {
            titulo: values.titulo,
            descripcion: values.descripcion,
            codigoOrigen: values.codigoOrigen?.trim() || undefined,
            tipoDocumental,
            especialidadCodigo,
            etapaCodigo,
            confidencialidad,
            estado: values.estado || undefined,
            fechaDocumento: values.fechaNoIdentificada
              ? undefined
              : values.fechaDocumento || undefined,
            fechaNoIdentificada: values.fechaNoIdentificada ?? false,
            responsable: values.responsable?.trim() || undefined,
            elaboro: values.elaboro?.trim() || undefined,
            reviso,
            aprobo: values.aprobo?.trim() || undefined,
            evidenciaAprobacion:
              values.evidenciaAprobacion?.trim() || undefined,
            palabrasClave: values.palabrasClave ?? [],
            proyectosRelacionados,
            metadatosExtra: cleanExtra,
          },
        },
        {
          onSuccess,
          onError: (err) => setSubmitError(getApiErrorMessage(err)),
        },
      );
      return;
    }

    if (isCatalog) {
      if (!linkedFile.nodeId) {
        setSubmitError("No se encontró el identificador del nodo de Alfresco.");
        return;
      }
      catalogarMutation.mutate(
        {
          ...ficha,
          alfrescoNodeId: linkedFile.nodeId,
          codigo: values.codigo.trim() || undefined,
        },
        {
          onSuccess: setResultado,
          onError: (err) => setSubmitError(getApiErrorMessage(err)),
        },
      );
    }
  };

  return { handleSubmitForm };
}
