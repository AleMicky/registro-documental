/**
 * Campos base de todo documento; no dependen de la configuración de la carpeta.
 * El código es el correlativo que genera el sistema y la fecha se pide siempre.
 */
export const CAMPO_CODIGO = "codigo";
export const CAMPO_FECHA = "fechaDocumento";

/** Fecha local en formato AAAA-MM-DD (toISOString daría la de UTC). */
export function fechaDeHoy(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}
