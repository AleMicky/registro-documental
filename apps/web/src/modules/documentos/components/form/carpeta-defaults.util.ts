import type { UseFormReturn } from "react-hook-form";
import { type CatCampoDocumentoItem, fechaDeHoy } from "@/modules/catalogos";
import type { CarpetaMetadatosConfigItem } from "@/modules/repositorio";
import type { DocumentoFichaFormValues } from "../../schemas";
import { NONE_VALUE } from "./documento-form.constants";

function readDefaultString(
  config: CarpetaMetadatosConfigItem,
  key: string,
  fallback?: string | null,
): string {
  const fromMap = config.valoresPorDefecto?.[key];
  if (typeof fromMap === "string" && fromMap.trim()) return fromMap.trim();
  return fallback?.trim() ?? "";
}

export function applyFolderDefaultsToForm(
  form: UseFormReturn<DocumentoFichaFormValues>,
  config: CarpetaMetadatosConfigItem,
): void {
  const dirty = form.formState.dirtyFields;
  const current = form.getValues();

  const tipo = readDefaultString(
    config,
    "tipoDocumental",
    config.defaultTipoDocumental,
  );
  if (
    tipo &&
    !dirty.tipoDocumental &&
    (!current.tipoDocumental || current.tipoDocumental === NONE_VALUE)
  ) {
    form.setValue("tipoDocumental", tipo);
  }

  const especialidad = readDefaultString(
    config,
    "especialidadCodigo",
    config.defaultEspecialidadCodigo,
  );
  if (
    especialidad &&
    !dirty.especialidadCodigo &&
    (!current.especialidadCodigo || current.especialidadCodigo === NONE_VALUE)
  ) {
    form.setValue("especialidadCodigo", especialidad);
  }

  const etapa = readDefaultString(
    config,
    "etapaCodigo",
    config.defaultEtapaCodigo,
  );
  if (
    etapa &&
    !dirty.etapaCodigo &&
    (!current.etapaCodigo || current.etapaCodigo === NONE_VALUE)
  ) {
    form.setValue("etapaCodigo", etapa);
  }

  const confidencialidad = readDefaultString(
    config,
    "confidencialidad",
    config.defaultConfidencialidad,
  );
  if (confidencialidad && !dirty.confidencialidad) {
    form.setValue("confidencialidad", confidencialidad);
  }

  const estado = readDefaultString(config, "estado", config.defaultEstado);
  if (estado && !dirty.estado) {
    form.setValue("estado", estado);
  }

  const textFieldPairs: Array<
    [keyof DocumentoFichaFormValues, string, string | null | undefined]
  > = [
    ["responsable", "responsable", config.defaultResponsable],
    ["elaboro", "elaboro", null],
    ["revisoTexto", "reviso", null],
    ["aprobo", "aprobo", null],
    ["evidenciaAprobacion", "evidenciaAprobacion", null],
    ["codigo", "codigo", null],
    ["codigoOrigen", "codigoOrigen", null],
    ["descripcion", "descripcion", null],
    ["fechaDocumento", "fechaDocumento", null],
    ["proyectosRelacionadosTexto", "proyectosRelacionados", null],
  ];

  for (const [formKey, metaKey, fallback] of textFieldPairs) {
    const val = readDefaultString(config, metaKey, fallback);
    const cur = current[formKey];
    if (
      val &&
      !dirty[formKey] &&
      (typeof cur !== "string" ||
        !cur.trim() ||
        // La fecha de hoy es un relleno: el valor de la carpeta tiene prioridad.
        (formKey === "fechaDocumento" && cur === fechaDeHoy()))
    ) {
      form.setValue(formKey, val as never);
    }
  }

  const rawKeywords = readDefaultString(config, "palabrasClave", null);
  const palabras =
    config.defaultPalabrasClave.length > 0
      ? config.defaultPalabrasClave
      : rawKeywords
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  if (
    palabras.length > 0 &&
    !dirty.palabrasClave &&
    (current.palabrasClave?.length ?? 0) === 0
  ) {
    form.setValue("palabrasClave", palabras);
  }

  // Aplicar valores por defecto para cualquier campo dinámico extra
  const extraDefaults: Record<string, string> = {
    ...(current.metadatosExtra ?? {}),
  };
  let extraChanged = false;
  for (const [k, v] of Object.entries(config.valoresPorDefecto ?? {})) {
    if (
      typeof v === "string" &&
      v.trim() &&
      (!extraDefaults[k] || !extraDefaults[k].trim())
    ) {
      extraDefaults[k] = v.trim();
      extraChanged = true;
    }
  }
  if (extraChanged && !dirty.metadatosExtra) {
    form.setValue("metadatosExtra", extraDefaults);
  }
}

export function findMissingFolderRequiredFields(
  values: DocumentoFichaFormValues,
  camposObligatorios: string[],
  camposCatalogo: CatCampoDocumentoItem[] = [],
): string[] {
  const labelMap = new Map(camposCatalogo.map((c) => [c.clave, c.etiqueta]));
  const missing: string[] = [];

  for (const fieldKey of camposObligatorios) {
    const isMissing = (() => {
      switch (fieldKey) {
        case "titulo":
          return !values.titulo?.trim();
        case "tipoDocumental":
          return !values.tipoDocumental || values.tipoDocumental === NONE_VALUE;
        case "especialidadCodigo":
          return (
            !values.especialidadCodigo ||
            values.especialidadCodigo === NONE_VALUE
          );
        case "etapaCodigo":
          return !values.etapaCodigo || values.etapaCodigo === NONE_VALUE;
        case "confidencialidad":
          return (
            !values.confidencialidad || values.confidencialidad === NONE_VALUE
          );
        case "estado":
          return !values.estado;
        case "codigo":
          return !values.codigo?.trim();
        case "fechaDocumento":
          return !values.fechaNoIdentificada && !values.fechaDocumento?.trim();
        case "responsable":
          return !values.responsable?.trim();
        case "elaboro":
          return !values.elaboro?.trim();
        case "reviso":
          return !values.revisoTexto?.trim();
        case "aprobo":
          return !values.aprobo?.trim();
        case "evidenciaAprobacion":
          return !values.evidenciaAprobacion?.trim();
        case "palabrasClave":
          return (values.palabrasClave?.length ?? 0) === 0;
        case "proyectosRelacionados":
          return !values.proyectosRelacionadosTexto?.trim();
        case "codigoOrigen":
          return !values.codigoOrigen?.trim();
        case "descripcion":
          return !values.descripcion?.trim();
        default: {
          const extraVal = values.metadatosExtra?.[fieldKey];
          return !extraVal || !extraVal.trim();
        }
      }
    })();

    if (isMissing) {
      missing.push(labelMap.get(fieldKey) ?? fieldKey);
    }
  }

  return missing;
}
