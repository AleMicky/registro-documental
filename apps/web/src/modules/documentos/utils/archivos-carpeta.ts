/** Archivos de una carpeta elegida o arrastrada, incluidas sus subcarpetas. */

/** Temporales y archivos de sistema que ninguna carpeta quiere registrar. */
const ARCHIVO_DE_SISTEMA = /^(\.|~\$)|^(thumbs\.db|desktop\.ini)$/i;

export const sinArchivosDeSistema = (files: File[]) =>
  files.filter((f) => !ARCHIVO_DE_SISTEMA.test(f.name));

/** Las entradas arrastradas no traen `webkitRelativePath`. */
const rutasArrastradas = new WeakMap<File, string>();

export const rutaDe = (file: File) =>
  rutasArrastradas.get(file) || file.webkitRelativePath || file.name;

/** Carpetas que contienen el archivo, de la elegida hacia adentro. */
export const carpetasDe = (file: File) =>
  rutaDe(file).split("/").filter(Boolean).slice(0, -1);

async function leerEntrada(entrada: FileSystemEntry): Promise<File[]> {
  if (ARCHIVO_DE_SISTEMA.test(entrada.name)) return [];
  if (entrada.isFile) {
    return new Promise((resolve, reject) =>
      (entrada as FileSystemFileEntry).file((f) => {
        rutasArrastradas.set(f, entrada.fullPath.replace(/^\//, ""));
        resolve([f]);
      }, reject),
    );
  }
  const lector = (entrada as FileSystemDirectoryEntry).createReader();
  const files: File[] = [];
  // El navegador entrega el contenido por tandas; vacía indica el final.
  for (;;) {
    const tanda = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      lector.readEntries(resolve, reject),
    );
    if (tanda.length === 0) return files;
    for (const hijo of tanda) files.push(...(await leerEntrada(hijo)));
  }
}

export function archivosArrastrados(data: DataTransfer): Promise<File[]> {
  // Las entradas solo se pueden pedir antes del primer await.
  const entradas = Array.from(data.items)
    .map((item) => item.webkitGetAsEntry())
    .filter((e): e is FileSystemEntry => e !== null);
  if (!entradas.some((e) => e.isDirectory)) {
    return Promise.resolve(Array.from(data.files));
  }
  return Promise.all(entradas.map(leerEntrada)).then((grupos) => grupos.flat());
}
