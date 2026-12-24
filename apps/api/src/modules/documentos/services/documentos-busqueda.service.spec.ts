import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { CampoSinonimosService } from '../../catalogos/services/campo-sinonimos.service';
import type { Documento } from '../entities/documento.entity';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosBusquedaService } from './documentos-busqueda.service';

describe('DocumentosBusquedaService', () => {
  it('expande sinónimos desde el motor de opciones al buscar por palabra clave', async () => {
    const sinonimosService = {
      listar: vi.fn().mockResolvedValue([
        {
          termino: 'Tubería de presión',
          sinonimos: ['tuberia forzada', 'penstock'],
        },
      ]),
    };

    const service = new DocumentosBusquedaService(
      {} as Repository<Documento>,
      {} as AlfrescoService,
      {} as DocumentosAccessService,
      sinonimosService as unknown as CampoSinonimosService,
    );

    const terms = await service.expandKeywordTerms('penstock');
    expect(terms).toContain('penstock');
    expect(terms).toContain('Tubería de presión');
    expect(terms).toContain('tuberia forzada');
  });
});
