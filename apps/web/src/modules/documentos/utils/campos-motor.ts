import { CAMPO_FECHA, type CatCampoDocumentoItem } from "@/modules/catalogos";
import type { CreateDocumentoPayload } from "../types";

/**
 * Campos que definen la identidad y el acceso del documento (código, retención,
 * permisos y flujo). Tienen su propia sección; el resto lo pinta el motor.
 */
const CAMPOS_DE_FICHA = new Set([
  "titulo",
  "tipoDocumental",
  "confidencialidad",
  "estado",
  "codigo",
  "descripcion",
]);

/** Campos con columna propia que se guardan como lista. */
const CAMPOS_LISTA = new Set([
  "reviso",
  "palabrasClave",
  "proyectosRelacionados",
]);

export function camposDelMotor(
  campos: CatCampoDocumentoItem[],
  camposVisibles?: string[],
): CatCampoDocumentoItem[] {
  // Lo que el sitio tiene en sus metadatos, más la fecha, que es campo base.
  const visibles = new Set([...(camposVisibles ?? []), CAMPO_FECHA]);
  return campos.filter(
    (c) => !CAMPOS_DE_FICHA.has(c.clave) && visibles.has(c.clave),
  );
}

/** Reparte los valores entre las columnas del documento y los metadatos extra. */
export function payloadDeCampos(
  campos: CatCampoDocumentoItem[],
  valores: Record<string, string>,
): Partial<CreateDocumentoPayload> {
  const columnas: Record<string, string | string[]> = {};
  const extra: Record<string, string> = {};

  for (const campo of campos) {
    const valor = valores[campo.clave]?.trim();
    if (!valor) continue;
    if (!campo.esSistema) extra[campo.clave] = valor;
    else if (CAMPOS_LISTA.has(campo.clave)) {
      columnas[campo.clave] = valor
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    } else columnas[campo.clave] = valor;
  }

  return {
    ...columnas,
    metadatosExtra: Object.keys(extra).length ? extra : undefined,
  };
}
