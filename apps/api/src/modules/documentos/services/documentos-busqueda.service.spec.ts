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

  function crearServicio({ ocultos = [] as string[], totalResto = 45 } = {}) {
    const skips: number[] = [];
    const takes: number[] = [];
    const qb: Record<string, unknown> = {};
    for (const m of [
      'leftJoinAndSelect',
      'andWhere',
      'orderBy',
      'addOrderBy',
    ]) {
      qb[m] = vi.fn(() => qb);
    }
    qb.skip = vi.fn((n: number) => (skips.push(n), qb));
    qb.take = vi.fn((n: number) => (takes.push(n), qb));
    qb.getMany = vi.fn().mockResolvedValue([]);
    qb.getCount = vi.fn().mockResolvedValue(totalResto);
    qb.getManyAndCount = vi.fn().mockResolvedValue([[], totalResto]);

    const nodo = (id: string) => ({ id, name: `${id}.pdf`, isFile: true });
    const alfrescoService: Record<string, unknown> = {
      isAppAdmin: () => true,
      searchNodes: vi.fn().mockResolvedValue({
        items: [nodo('a'), nodo('b'), nodo('secreto')],
        pagination: { hasMoreItems: true },
      }),
      extractSiteIdFromPath: () => null,
      buildShareDocumentUrl: () => 'url',
    };
    const accessService = {
      canReadReservada: () => true,
      getNodosOcultos: vi.fn().mockResolvedValue(new Set(ocultos)),
    };
    const service = new DocumentosBusquedaService(
      { createQueryBuilder: () => qb } as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
      accessService as unknown as DocumentosAccessService,
    );
    return { service, skips, takes, qb, alfrescoService };
  }
  const usuario = { username: 'u', roles: [] } as never;

  it('no lista como archivo sin ficha un documento que el usuario no puede ver', async () => {
    const { service } = crearServicio({ ocultos: ['secreto'] });

    const res = await service.buscar({ q: 'acta' }, usuario);

    expect(res.items.map((i) => i.alfrescoNodeId)).toEqual(['a', 'b']);
    expect(res.total).toBe(47);
    expect(res.fullTextTruncado).toBe(true);
  });

  it('pagina primero el texto completo y luego las fichas sin saltos', async () => {
    const { service, skips, takes } = crearServicio();

    const primera = await service.buscar({ q: 'acta', limit: 2 }, usuario);
    const segunda = await service.buscar(
      { q: 'acta', limit: 2, page: 2 },
      usuario,
    );

    expect(primera.items).toHaveLength(2);
    expect(segunda.items.map((i) => i.alfrescoNodeId)).toEqual(['secreto']);
    // La página 1 la llena el texto completo: solo se cuentan las fichas.
    expect(skips).toEqual([0]);
    expect(takes).toEqual([1]);
    expect(segunda.totalPages).toBe(24);
  });

  it('al ordenar por título mezcla contenido y fichas antes de paginar', async () => {
    const { service, takes, qb } = crearServicio({ totalResto: 1 });
    qb.getManyAndCount = vi
      .fn()
      .mockResolvedValue([
        [{ alfrescoNodeId: 'ficha', titulo: 'Avance', nombreArchivo: 'z.pdf' }],
        1,
      ]);
    const pagina = (page: number) =>
      service.buscar({ q: 'acta', orden: 'titulo', limit: 2, page }, usuario);

    const ids = [...(await pagina(1)).items, ...(await pagina(2)).items].map(
      (i) => i.alfrescoNodeId,
    );

    expect(ids).toEqual(['a', 'ficha', 'b', 'secreto']);
    expect(takes).toEqual([2, 4]);
  });

  it('sin texto lista también los archivos del sitio sin ficha', async () => {
    const { service, alfrescoService } = crearServicio({ totalResto: 0 });
    alfrescoService.listSites = vi.fn().mockResolvedValue({
      items: [
        { id: 'obras', documentLibraryId: 'lib-obras' },
        { id: 'otro', documentLibraryId: 'lib-otro' },
      ],
    });

    const res = await service.buscar({ sitio: 'obras' }, usuario);

    const { query } = (alfrescoService.searchNodes as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as { query: string };
    expect(query).toContain('lib-obras');
    expect(query).not.toContain('lib-otro');
    expect(query).not.toContain('TEXT:');
    expect(res.items.map((i) => i.alfrescoNodeId)).toEqual([
      'a',
      'b',
      'secreto',
    ]);
    expect(res.items.every((i) => !i.hasFicha)).toBe(true);
    expect(res).toMatchObject({ total: 3, usedFullText: false });
  });

  it('con un filtro de la ficha y sin texto no consulta a Alfresco', async () => {
    const { service, alfrescoService } = crearServicio();
    await service.buscar({ tipoDocumental: 'INF' }, usuario);
    expect(alfrescoService.searchNodes).not.toHaveBeenCalled();
  });

  it('avisa si no se pudieron leer los sitios del usuario', async () => {
    const { service, alfrescoService } = crearServicio();
    alfrescoService.isAppAdmin = () => false;
    alfrescoService.listUserSites = vi.fn().mockRejectedValue(new Error('x'));

    const res = await service.buscar({ q: 'acta' }, usuario);

    expect(res.usedFullText).toBe(false);
    expect(res.fullTextFallo).toBe(true);
  });
});
