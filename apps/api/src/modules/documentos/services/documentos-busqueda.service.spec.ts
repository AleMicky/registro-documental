import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { PalabrasClaveService } from '../../catalogos/services/palabras-clave.service';
import type { Documento } from '../entities/documento.entity';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosBusquedaService } from './documentos-busqueda.service';

describe('DocumentosBusquedaService', () => {
  it('expande sinónimos desde cat_palabras_clave al buscar por palabra clave', async () => {
    const palabrasService = {
      list: vi.fn().mockResolvedValue([
        {
          nombreNormalizado: 'Tubería de presión',
          sinonimos: ['tuberia forzada', 'penstock'],
        },
      ]),
    };

    const service = new DocumentosBusquedaService(
      {} as Repository<Documento>,
      {} as AlfrescoService,
      {} as DocumentosAccessService,
      palabrasService as unknown as PalabrasClaveService,
    );

    const terms = await service.expandKeywordTerms('penstock');
    expect(terms).toContain('penstock');
    expect(terms).toContain('Tubería de presión');
    expect(terms).toContain('tuberia forzada');
  });
});
