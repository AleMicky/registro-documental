import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import { AlfrescoCmmService } from './alfresco-cmm.service';

function createConfigMock(): ConfigService {
  return {
    get: vi.fn((_key: string, fallback?: unknown) => fallback),
    getOrThrow: vi.fn(() => 'admin'),
  } as unknown as ConfigService;
}

describe('AlfrescoCmmService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('crea modelo, aspecto, propiedad y activa el modelo en Alfresco CMM', async () => {
    const fetchMock = vi
      .fn()
      // GET model -> 404
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      // POST model -> 201
      .mockResolvedValueOnce(new Response('{}', { status: 201 }))
      // GET aspect -> 404
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      // POST aspect -> 201
      .mockResolvedValueOnce(new Response('{}', { status: 201 }))
      // PUT property -> 200
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))
      // PUT status ACTIVE -> 200
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));

    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new AlfrescoCmmService(createConfigMock());
    const result = await service.ensurePropertyInCustomModel({
      modelName: 'endeDinamico',
      namespaceUri: 'http://www.endeandina.bo/model/dinamico/1.0',
      prefix: 'endedin',
      aspectName: 'endedin:metadatosExtraDocumento',
      propertyName: 'endedin:codigoContrato',
      title: 'Código de contrato',
      tipoControl: 'TEXTO',
    });

    expect(result.synced).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it('retorna synced=false sin lanzar excepción si Alfresco falla', async () => {
    global.fetch = vi
      .fn()
      .mockRejectedValue(new Error('ECONNREFUSED')) as unknown as typeof fetch;

    const service = new AlfrescoCmmService(createConfigMock());
    const result = await service.ensurePropertyInCustomModel({
      modelName: 'endeDinamico',
      namespaceUri: 'http://www.endeandina.bo/model/dinamico/1.0',
      prefix: 'endedin',
      aspectName: 'endedin:metadatosExtraDocumento',
      propertyName: 'endedin:codigoContrato',
      title: 'Código de contrato',
      tipoControl: 'TEXTO',
    });

    expect(result.synced).toBe(false);
    expect(result.message).toContain('ECONNREFUSED');
  });
});
