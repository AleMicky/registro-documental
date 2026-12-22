import { describe, expect, it, vi } from 'vitest';
import { ModelosCmmService } from './modelos-cmm.service';

describe('ModelosCmmService', () => {
  it('crea, activa y elimina modelos CMM registrando auditoría', async () => {
    const modelsService = {
      listCmmModels: vi.fn().mockResolvedValue([]),
      getCmmModelDetail: vi.fn(),
      createCmmModel: vi.fn().mockResolvedValue({
        name: 'endeExtra',
        namespacePrefix: 'endeext',
        namespaceUri: 'http://ende.bo/extra',
        status: 'DRAFT',
      }),
      setCmmModelStatus: vi.fn().mockResolvedValue({
        name: 'endeExtra',
        status: 'ACTIVE',
      }),
      deleteCmmModel: vi.fn().mockResolvedValue(undefined),
      listDictionaryTypes: vi.fn(),
      listDictionaryAspects: vi.fn(),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new ModelosCmmService(
      modelsService as never,
      auditoria as never,
    );

    const created = await service.createModel(
      {
        name: 'endeExtra',
        namespacePrefix: 'endeext',
        namespaceUri: 'http://ende.bo/extra',
      },
      'admin',
    );
    expect(created.name).toBe('endeExtra');

    await service.updateModelStatus('endeExtra', { status: 'ACTIVE' }, 'admin');
    await service.deleteModel('endeExtra', 'admin');
    expect(auditoria.registrar).toHaveBeenCalledTimes(3);
  });
});
