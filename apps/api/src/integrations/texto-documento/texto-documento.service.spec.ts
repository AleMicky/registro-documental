import { afterEach, describe, expect, it, vi } from 'vitest';
import { TextoDocumentoService } from './texto-documento.service';

vi.mock('node:fs', () => ({
  openAsBlob: vi.fn().mockResolvedValue(new Blob(['x'])),
}));

const LARGO = 'texto legible '.repeat(10).trim();
const PDF = { path: '/tmp/x', mimetype: 'application/pdf' };

function crear(respuestas: Response[], ocrUrl = 'http://ocr') {
  const fetchMock = vi.fn();
  respuestas.forEach((r) => fetchMock.mockResolvedValueOnce(r));
  vi.stubGlobal('fetch', fetchMock);
  const valores: Record<string, string> = {
    TRANSFORM_URL: 'http://aio/',
    TRANSFORM_OCR_URL: ocrUrl,
  };
  const service = new TextoDocumentoService({
    get: (clave: string, defecto?: string) => valores[clave] ?? defecto,
  } as never);
  return { service, urls: () => fetchMock.mock.calls.map(([url]) => url) };
}

describe('TextoDocumentoService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('no usa OCR si el archivo ya tiene texto', async () => {
    const { service, urls } = crear([new Response(LARGO)]);
    await expect(service.extraer(PDF)).resolves.toEqual({
      texto: LARGO,
      ocr: false,
    });
    expect(urls()).toEqual(['http://aio/transform']);
  });

  it('pasa por OCR un PDF escaneado', async () => {
    const { service, urls } = crear([
      new Response(' '),
      new Response('pdf con texto'),
      new Response(LARGO),
    ]);
    await expect(service.extraer(PDF)).resolves.toEqual({
      texto: LARGO,
      ocr: true,
    });
    expect(urls()).toEqual([
      'http://aio/transform',
      'http://ocr/transform',
      'http://aio/transform',
    ]);
  });

  it('queda sin texto si no hay OCR o el formato no se admite', async () => {
    const sinOcr = crear([new Response('')], '');
    await expect(sinOcr.service.extraer(PDF)).resolves.toEqual({
      texto: '',
      ocr: false,
    });
    const imagen = crear([new Response('', { status: 400 })]);
    await expect(
      imagen.service.extraer({ path: '/tmp/x', mimetype: 'image/png' }),
    ).resolves.toEqual({ texto: '', ocr: false });
  });
});
