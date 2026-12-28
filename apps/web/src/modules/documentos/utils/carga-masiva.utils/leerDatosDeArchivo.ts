import { leerMetadatosArchivo } from "../metadatos-archivo";

/** Propiedades del archivo con las claves de la ficha; null si no hay. */
export async function leerDatosDeArchivo(
  file: File,
): Promise<Record<string, string> | null> {
  const meta = await leerMetadatosArchivo(file).catch(() => null);
  if (!meta) return null;

  const datos: Record<string, string> = {};
  const poner = (clave: string, valor: string | undefined) => {
    if (valor) datos[clave] = valor;
  };
  poner("titulo", meta.titulo?.slice(0, 255));
  poner("descripcion", meta.descripcion?.slice(0, 2000));
  poner("elaboro", meta.autor?.slice(0, 200));
  poner("palabrasClave", meta.palabrasClave?.join(", "));
  if (/^\d{4}-\d{2}-\d{2}$/.test(meta.fecha ?? "")) {
    poner("fechaDocumento", meta.fecha);
  }
  return datos;
}
