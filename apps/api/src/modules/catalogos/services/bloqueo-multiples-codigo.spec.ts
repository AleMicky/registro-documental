import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import type { CatEsquemaCodificacion } from '../entities/cat-esquema-codificacion.entity';
import { CamposDocumentoService } from './campos-documento.service';
import { EsquemaCodificacionService } from './esquema-codificacion.service';

const user = { sub: 'u-1', username: 'admin' };
const segmento = { orden: 1, etiqueta: 'X', usaEnCorrelativo: true, obligatorio: true };

describe('campos múltiples en el código', () => {
  it('no deja agregarlos al formato', async () => {
    const repo = {
      findOne: vi.fn().mockResolvedValue({ id: 'e1', segmentos: [] }),
      save: vi.fn(),
      manager: { findOne: vi.fn().mockResolvedValue({ etiqueta: 'Áreas' }) },
    };
    const service = new EsquemaCodificacionService(
      repo as unknown as Repository<CatEsquemaCodificacion>,
    );

    await expect(
      service.update(
        'e1',
        {
          segmentos: [
            { ...segmento, tipo: 'METADATO', campoClave: 'areas' },
            { ...segmento, orden: 2, tipo: 'CORRELATIVO' },
          ],
        },
        user,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('no deja volver múltiple un campo que ya está en un formato', async () => {
    const repo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'c1',
        clave: 'areas',
        etiqueta: 'Áreas',
        tipoControl: 'SELECCION',
        alfrescoPropiedad: 'p:areas',
      }),
      save: vi.fn(),
      manager: {
        find: vi.fn().mockResolvedValue([
          { nombre: 'Formato A', segmentos: [{ campoClave: 'areas' }] },
        ]),
      },
    };
    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
    );

    await expect(
      service.update('c1', { tipoControl: 'SELECCION_MULTIPLE' }, user),
    ).rejects.toThrow(ConflictException);
    expect(repo.save).not.toHaveBeenCalled();
  });
});
