import { afterEach, describe, expect, it, vi } from 'vitest';
import { OllamaService } from './ollama.service';

const params = {
  modelo: 'm',
  instrucciones: 'i',
  mensaje: 'x',
  esquema: { type: 'object' },
  contexto: 10,
  maxTokens: 5,
};
const service = new OllamaService({
  get: (_: string, defecto?: string) => defecto,
} as never);
const responder = (cuerpo: unknown, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(JSON.stringify(cuerpo), { status })),
  );

describe('OllamaService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('devuelve el JSON del modelo y le impone el esquema', async () => {
    responder({ message: { content: '{"titulo":"A"}' } });
    await expect(service.generarJson(params)).resolves.toEqual({ titulo: 'A' });
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('http://localhost:11434/api/chat');
    expect(JSON.parse(init?.body as string)).toMatchObject({
      think: false,
      format: params.esquema,
    });
  });

  it('avisa si la respuesta quedó cortada', async () => {
    responder({ message: { content: '{"titulo":' }, done_reason: 'length' });
    await expect(service.generarJson(params)).rejects.toThrow('incompleta');
  });

  it('distingue modelo no instalado de servicio caído', async () => {
    responder({ error: 'not found' }, 404);
    await expect(service.generarJson(params)).rejects.toThrow('"m"');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('caído')));
    await expect(service.generarJson(params)).rejects.toThrow('disponible');
  });
});
