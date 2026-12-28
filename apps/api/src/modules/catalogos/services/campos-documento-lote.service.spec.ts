import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { CreateCampoDocumentoDto } from '../dto/campos-documento.dto';
import { CamposDocumentoLoteService } from './campos-documento-lote.service';
import type { CampoOpcionesService } from './campo-opciones.service';
import type { CamposDocumentoService } from './campos-documento.service';

const dto = (clave: string): CreateCampoDocumentoDto => ({
  clave,
  etiqueta: clave.toUpperCase(),
  alfrescoPropiedad: `endedin:${clave}`,
});

describe('CamposDocumentoLoteService', () => {
  it('sigue con los demás cuando uno falla e informa cuál fue', async () => {
    const create = vi.fn((d: CreateCampoDocumentoDto) =>
      d.clave === 'dos'
        ? Promise.reject(new ConflictException('Clave repetida'))
        : Promise.resolve({ id: d.clave, clave: d.clave }),
    );
    const service = new CamposDocumentoLoteService(
      {
        create,
      } as unknown as CamposDocumentoService,
      {} as CampoOpcionesService,
    );

    const result = await service.createMany(
      [dto('uno'), dto('dos'), dto('tres')],
      'admin',
    );

    expect(result.creados.map((c) => [c.indice, c.clave])).toEqual([
      [0, 'uno'],
      [2, 'tres'],
    ]);
    expect(result.errores).toEqual([
      { indice: 1, etiqueta: 'DOS', mensaje: 'Clave repetida' },
    ]);
  });

  it('crea las opciones del campo y avisa las que fallan', async () => {
    const createOpcion = vi.fn((o: { codigo: string }) =>
      o.codigo === 'B'
        ? Promise.reject(new ConflictException('repetida'))
        : Promise.resolve({}),
    );
    const service = new CamposDocumentoLoteService(
      {
        create: vi.fn().mockResolvedValue({ id: 'campo-1' }),
      } as unknown as CamposDocumentoService,
      { create: createOpcion } as unknown as CampoOpcionesService,
    );

    const result = await service.createMany(
      [
        {
          ...dto('area'),
          siteId: 'sitio',
          opciones: [
            { codigo: 'A', valor: 'Alfa' },
            { codigo: 'B', valor: 'Beta' },
          ],
        },
      ],
      'admin',
    );

    expect(createOpcion).toHaveBeenCalledWith(
      { campoId: 'campo-1', siteId: 'sitio', codigo: 'A', valor: 'Alfa' },
      'admin',
    );
    expect(result.creados[0].opcionesConError).toEqual(['Beta']);
  });
});
