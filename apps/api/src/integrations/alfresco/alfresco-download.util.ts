import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';

/**
 * `fetch` con límite de tiempo solo hasta recibir las cabeceras. Con
 * `AbortSignal.timeout` se cortaría también una descarga larga a medio camino.
 */
export async function fetchHeadersWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** `fetch` normal: el límite cubre también la lectura de la respuesta. */
export function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}

/** Cuerpo y metadatos de una respuesta de descarga, sin leerla en memoria. */
export function toDownloadStream(response: Response) {
  const stream = response.body
    ? Readable.fromWeb(response.body as ReadableStream)
    : Readable.from([]);
  // Con `content-encoding`, la longitud es la comprimida y no sirve.
  const length = response.headers.get('content-encoding')
    ? Number.NaN
    : Number(response.headers.get('content-length') ?? Number.NaN);

  return {
    stream,
    contentType:
      response.headers.get('content-type') || 'application/octet-stream',
    contentLength: Number.isFinite(length) ? length : undefined,
  };
}
