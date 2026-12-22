import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AuditoriaService } from '../../auditoria';
import type { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CamposDocumentoService } from './campos-documento.service';

describe('CamposDocumentoService', () => {
  it('lista campos activos ordenados por orden y etiqueta', async () => {
    const repo = {
      find: vi.fn().mockResolvedValue([
        {
          id: '1',
          clave: 'tipoDocumental',
          etiqueta: 'Tipo documental',
          alfrescoPropiedad: 'ende:tipoDocumental',
          activo: true,
        },
      ]),
    };

    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
    );

    const list = await service.list(true, 'DOCUMENTO');
    expect(list).toHaveLength(1);
    expect(repo.find).toHaveBeenCalledWith({
      where: { activo: true, ambito: 'DOCUMENTO' },
      order: { ambito: 'ASC', orden: 'ASC', etiqueta: 'ASC' },
    });
  });

  it('actualiza un campo de documento y registra auditoría', async () => {
    const existing = {
      id: 'campo-1',
      clave: 'especialidadCodigo',
      etiqueta: 'Especialidad',
      alfrescoPropiedad: 'ende:especialidad',
      visiblePorDefecto: true,
      obligatorioPorDefecto: false,
      orden: 20,
      activo: true,
    };
    const repo = {
      findOne: vi.fn().mockResolvedValue(existing),
      save: vi.fn((entity: Record<string, unknown>) => Promise.resolve(entity)),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };

    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
      auditoria as unknown as AuditoriaService,
    );

    const updated = await service.update(
      'campo-1',
      { obligatorioPorDefecto: true },
      { sub: 'u-1', username: 'admin' },
    );

    expect(updated.obligatorioPorDefecto).toBe(true);
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'CAMPO_DOCUMENTO_ACTUALIZADO',
        recursoId: 'campo-1',
      }),
    );
  });

  it('lanza NotFoundException si el campo no existe', async () => {
    const repo = { findOne: vi.fn().mockResolvedValue(null) };
    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
    );

    await expect(
      service.update('missing', { activo: false }, { sub: 'u-1' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rechaza crear campo SELECCION sin opciones', async () => {
    const repo = { findOne: vi.fn().mockResolvedValue(null) };
    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
    );

    await expect(
      service.create(
        {
          clave: 'prioridad',
          etiqueta: 'Prioridad',
          alfrescoPropiedad: 'endedin:prioridad',
          tipoControl: 'SELECCION',
          opciones: [],
        },
        { sub: 'u-1', username: 'admin' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('elimina cualquier campo de metadatos y registra auditoría', async () => {
    const repo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'dyn-1',
        clave: 'prioridad',
        alfrescoPropiedad: 'endedin:prioridad',
        esSistema: false,
      }),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };

    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
      auditoria as unknown as AuditoriaService,
    );

    await service.remove('dyn-1', { sub: 'u-1', username: 'admin' });
    expect(repo.delete).toHaveBeenCalledWith({ id: 'dyn-1' });
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'CAMPO_DOCUMENTO_ELIMINADO',
        recursoId: 'dyn-1',
      }),
    );
  });
});
