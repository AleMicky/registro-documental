import type { ModoRevision } from "@/store/carga-masiva.store";
import type { BulkRowItem, SelectedSpaceFolder } from "../types";

/** Preguardado del lote en este navegador, separado por usuario. */
export interface Borrador {
  rows: BulkRowItem[];
  selectedFolder: SelectedSpaceFolder | null;
  modo: ModoRevision;
}

type FilaGuardada = Omit<BulkRowItem, "file">;
type Cabecera = Omit<Borrador, "rows"> & { rows: FilaGuardada[] };

const CABECERAS = "borradores";
const ARCHIVOS = "archivos";

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("registro-documental-carga", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(CABECERAS);
      req.result.createObjectStore(ARCHIVOS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const pedir = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const terminar = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

const rango = (usuario: string) =>
  IDBKeyRange.bound(`${usuario}:`, `${usuario}:\uffff`);

/** Cada archivo se escribe una sola vez; los datos, en cada cambio. */
export async function guardarBorrador(usuario: string, borrador: Borrador) {
  const db = await abrir();
  try {
    const tx = db.transaction([CABECERAS, ARCHIVOS], "readwrite");
    const fin = terminar(tx);
    const archivos = tx.objectStore(ARCHIVOS);
    const guardados = new Set(
      await pedir(archivos.getAllKeys(rango(usuario))),
    );
    for (const row of borrador.rows) {
      const clave = `${usuario}:${row.id}`;
      if (!guardados.delete(clave)) archivos.put(row.file, clave);
    }
    for (const sobrante of guardados) archivos.delete(sobrante);
    const cabecera: Cabecera = {
      ...borrador,
      rows: borrador.rows.map(({ file: _file, ...fila }) => fila),
    };
    tx.objectStore(CABECERAS).put(cabecera, usuario);
    await fin;
  } finally {
    db.close();
  }
}

export async function leerBorrador(usuario: string): Promise<Borrador | null> {
  const db = await abrir();
  try {
    const tx = db.transaction([CABECERAS, ARCHIVOS], "readonly");
    const cabecera = await pedir<Cabecera | undefined>(
      tx.objectStore(CABECERAS).get(usuario),
    );
    if (!cabecera) return null;
    const rows: BulkRowItem[] = [];
    for (const fila of cabecera.rows) {
      const file = await pedir<File | undefined>(
        tx.objectStore(ARCHIVOS).get(`${usuario}:${fila.id}`),
      );
      if (file) rows.push({ ...fila, file });
    }
    return { ...cabecera, rows };
  } finally {
    db.close();
  }
}

export async function borrarBorrador(usuario: string) {
  const db = await abrir();
  try {
    const tx = db.transaction([CABECERAS, ARCHIVOS], "readwrite");
    const fin = terminar(tx);
    tx.objectStore(CABECERAS).delete(usuario);
    tx.objectStore(ARCHIVOS).delete(rango(usuario));
    await fin;
  } finally {
    db.close();
  }
}
