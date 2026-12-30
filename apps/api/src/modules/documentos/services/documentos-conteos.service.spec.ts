import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import type { Documento } from '../entities/documento.entity';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosConteosService } from './documentos-conteos.service';

describe('DocumentosConteosService', () => {
  it('cuenta por opción sin aplicar el propio filtro y separa las listas', async () => {
    const consultas: { condiciones: string[]; expresion?: string }[] = [];
    const filas: Record<string, { valor: string | null; total: string }[]> = {
      tipoDocumental: [
        { valor: 'Acta', total: '2' },
        { valor: 'ACTA', total: '1' },
        { valor: null, total: '4' },
      ],
      palabrasClave: [
        { valor: '["Presa", "Túnel"]', total: '1' },
        { valor: '["presa"]', total: '2' },
      ],
    };
    const createQueryBuilder = () => {
      const consulta: (typeof consultas)[number] = { condiciones: [] };
      consultas.push(consulta);
      const qb: Record<string, unknown> = {};
      for (const m of ['leftJoinAndSelect', 'addSelect', 'setParameters', 'groupBy']) {
        qb[m] = () => qb;
      }
      qb.andWhere = (sql: string) => (consulta.condiciones.push(sql), qb);
      qb.select = (sql: string) => ((consulta.expresion = sql), qb);
      qb.getRawMany = () =>
        Promise.resolve(
          Object.entries(filas).find(([c]) =>
            consulta.expresion?.includes(`documento.${c} `),
          )?.[1] ?? [],
        );
      return qb;
    };
    const campos = [
      { clave: 'tipoDocumental', tipoControl: 'SELECT_CATALOGO', esSistema: true },
      { clave: 'palabrasClave', tipoControl: 'SELECCION_MULTIPLE', esSistema: true },
      { clave: 'titulo', tipoControl: 'TEXTO', esSistema: true },
    ];
    const service = new DocumentosConteosService(
      {
        createQueryBuilder,
        metadata: { columns: campos.map((c) => ({ propertyName: c.clave })) },
      } as unknown as Repository<Documento>,
      { isAppAdmin: () => true } as unknown as AlfrescoService,
      {
        canReadReservada: () => true,
        getNodosOcultos: vi.fn().mockResolvedValue(new Set()),
      } as unknown as DocumentosAccessService,
      { list: vi.fn().mockResolvedValue(campos) } as unknown as CamposDocumentoService,
    );

    const { metadatos } = await service.contar(
      { metadatos: { tipoDocumental: 'ACTA' } },
      { username: 'u', roles: [] } as never,
    );

    expect(metadatos).toEqual({
      tipoDocumental: { ACTA: 3 },
      palabrasClave: { PRESA: 3, TÚNEL: 1 },
    });
    const de = (clave: string) =>
      consultas.find((c) => c.expresion?.includes(clave))?.condiciones;
    expect(de('tipoDocumental')).toEqual([]);
    expect(de('palabrasClave')).toHaveLength(1);
  });
});
