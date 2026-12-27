import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AuditoriaService } from '../../auditoria';
import type { CatEsquemaCodificacion } from '../entities/cat-esquema-codificacion.entity';
import { EsquemaCodificacionService } from './esquema-codificacion.service';

describe('EsquemaCodificacionService', () => {
  it('rechaza guardar un esquema sin segmento CORRELATIVO', async () => {
    const repo = {
      findOne: vi.fn().mockResolvedValue({ id: 'esq-1', nombre: 'Estándar' }),
      save: vi.fn(),
    };
    const service = new EsquemaCodificacionService(
      repo as unknown as Repository<CatEsquemaCodificacion>,
    );

    await expect(
      service.update(
        'esq-1',
        {
          segmentos: [
            {
              orden: 1,
              tipo: 'PREFIJO_FIJO',
              etiqueta: 'Institución',
              valorFijo: 'EC',
              usaEnCorrelativo: false,
              obligatorio: true,
            },
          ],
        },
        { sub: 'u-1', username: 'admin' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('normaliza segmentos ordenados y registra auditoría al actualizar', async () => {
    const repo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'esq-1',
        nombre: 'Estándar',
        separador: '-',
        segmentos: [],
      }),
      save: vi.fn((entity: Record<string, unknown>) => Promise.resolve(entity)),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };

    const service = new EsquemaCodificacionService(
      repo as unknown as Repository<CatEsquemaCodificacion>,
      auditoria as unknown as AuditoriaService,
    );

    const saved = await service.update(
      'esq-1',
      {
        separador: '-',
        digitosCorrelativo: 4,
        segmentos: [
          {
            orden: 2,
            tipo: 'CORRELATIVO',
            etiqueta: 'Correlativo',
            usaEnCorrelativo: false,
            obligatorio: true,
          },
          {
            orden: 1,
            tipo: 'METADATO',
            etiqueta: 'Proyecto',
            campoClave: 'proyectoCodigo',
            usaEnCorrelativo: true,
            obligatorio: true,
          },
        ],
      },
      { sub: 'u-1', username: 'admin' },
    );

    expect(saved.digitosCorrelativo).toBe(4);
    expect(saved.segmentos[0].campoClave).toBe('proyectoCodigo');
    expect(saved.segmentos[0].orden).toBe(1);
    expect(saved.segmentos[1].tipo).toBe('CORRELATIVO');
    expect(saved.segmentos[1].orden).toBe(2);
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'ESQUEMA_CODIFICACION_ACTUALIZADO',
        recursoId: 'esq-1',
      }),
    );
  });

  it('rechaza un prefijo que ya usa el formato de otro sitio', async () => {
    const fijo = { orden: 1, tipo: 'PREFIJO_FIJO', etiqueta: 'Prefijo' };
    const repo = {
      findOne: vi.fn().mockResolvedValue(null),
      find: vi.fn().mockResolvedValue([
        {
          nombre: 'Formato A',
          siteId: 'a',
          segmentos: [{ ...fijo, valorFijo: 'OBRA' }],
        },
      ]),
      save: vi.fn(),
    };
    const service = new EsquemaCodificacionService(
      repo as unknown as Repository<CatEsquemaCodificacion>,
    );

    await expect(
      service.create(
        {
          codigo: 'B_STD',
          nombre: 'Formato B',
          siteId: 'b',
          segmentos: [
            {
              ...fijo,
              tipo: 'PREFIJO_FIJO',
              valorFijo: 'obra',
              usaEnCorrelativo: false,
              obligatorio: true,
            },
            {
              orden: 2,
              tipo: 'CORRELATIVO',
              etiqueta: 'Correlativo',
              usaEnCorrelativo: false,
              obligatorio: true,
            },
          ],
        },
        { sub: 'u-1', username: 'admin' },
      ),
    ).rejects.toThrow('ya lo usa');
    expect(repo.save).not.toHaveBeenCalled();
  });
});
